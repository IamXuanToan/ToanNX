"""Kiểm đồng bộ token push và ranh giới chủ thiết bị trên PostgreSQL local."""

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from typing import Any
from unittest.mock import Mock

import pytest
from django.db import close_old_connections, connections
from django.utils import timezone

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.system.models.push_device import PushDevice
from app.system.models.user import User
from app.system.repositories.push_device_repository import PushDeviceRepository
from app.system.services.fcm_client import FcmClient
from app.system.services.push_device_service import PushDeviceService
from app.system.tests.factories.user_factory import UserFactory

pytestmark = pytest.mark.django_db(transaction=True)


@pytest.fixture
def other_user() -> User:
    """Tạo tài khoản nhận chuyển chủ, chỉ thuộc DB kiểm thử.

    Returns:
        Người dùng thứ hai của ca kiểm tra.
    """
    return UserFactory()


def configured_service(repository: PushDeviceRepository | None = None) -> PushDeviceService:
    """Dựng service không gọi Firebase thật.

    Args:
        repository: Repository thật hoặc đối tượng đã gắn điểm đồng bộ của test.

    Returns:
        Service có cấu hình Firebase được mô phỏng.
    """
    client = Mock(spec=FcmClient)
    client.is_configured.return_value = True
    return PushDeviceService(repository=repository, fcm_client=client)


def test_concurrent_registration_same_token(user: Any, monkeypatch: Any) -> None:
    """Hai tab đăng ký cùng token đều thành công và chỉ tạo một thiết bị."""
    barrier = Barrier(2)
    original_create = PushDeviceRepository.create

    def simultaneous_create(self: PushDeviceRepository, **fields: Any) -> PushDevice:
        """Giữ cả hai lượt tạo của cách cũ ở trước INSERT để tái hiện race.

        Args:
            self: Repository của riêng luồng.
            **fields: Dữ liệu tạo cùng actor.

        Returns:
            Thiết bị vừa tạo, hoặc lỗi conflict nếu phương thức cũ chưa xử lý race.
        """
        barrier.wait(timeout=5)
        return original_create(self, **fields)

    monkeypatch.setattr(PushDeviceRepository, "create", simultaneous_create)

    def register_from_tab() -> str:
        """Đăng ký qua kết nối riêng của tab mô phỏng.

        Returns:
            ID thiết bị sau khi đăng ký thành công.
        """
        close_old_connections()
        try:
            return str(configured_service().register(user, "fake-concurrent-token", "QA", "QA agent").pk)
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as executor:
        first = executor.submit(register_from_tab)
        second = executor.submit(register_from_tab)
        assert first.result(timeout=10) == second.result(timeout=10)
    assert PushDevice.objects.filter(fcm_token="fake-concurrent-token").count() == 1


def test_unregister_does_not_delete_device_transferred_before_delete(
    user: Any, other_user: Any, monkeypatch: Any
) -> None:
    """Lượt gỡ của A không xóa thiết bị đã chuyển sang B trước câu DELETE."""
    device = PushDevice.objects.create(user=user, fcm_token="fake-transfer-token")
    repository = PushDeviceRepository()
    original_delete = repository.hard_delete
    original_delete_where = repository.hard_delete_where

    def transfer_then_delete(instance: PushDevice) -> None:
        """Mô phỏng chuyển chủ sau bước đọc của cách xóa theo ID.

        Args:
            instance: Thiết bị đã đọc với chủ cũ.

        """
        PushDevice.objects.filter(pk=device.pk).update(user=other_user)
        original_delete(instance)

    def transfer_then_delete_where(**filters: Any) -> int:
        """Mô phỏng cùng thời điểm chuyển chủ với cách DELETE có điều kiện.

        Args:
            **filters: Điều kiện chủ/token của lệnh xóa.

        Returns:
            Số bản ghi bị xóa.
        """
        PushDevice.objects.filter(pk=device.pk).update(user=other_user)
        return original_delete_where(**filters)

    monkeypatch.setattr(repository, "hard_delete", transfer_then_delete)
    monkeypatch.setattr(repository, "hard_delete_where", transfer_then_delete_where)
    configured_service(repository).unregister(user, device.fcm_token)
    assert PushDevice.objects.filter(pk=device.pk, user=other_user).exists()


def test_registration_transfers_owner_and_preserves_creator(user: Any, other_user: Any) -> None:
    """Đổi tài khoản cập nhật cùng thiết bị, giữ người tạo và ghi người sửa mới."""
    service = configured_service()
    first = service.register(user, "fake-owner-token", "A", "agent A")
    second = service.register(other_user, "fake-owner-token", "B", "agent B")
    assert first.pk == second.pk
    second.refresh_from_db()
    assert second.user_id == other_user.pk
    assert second.created_by_id == user.pk
    assert second.updated_by_id == other_user.pk


def test_registration_restores_legacy_deleted_device(user: Any) -> None:
    """Khôi phục token legacy đã xóa mềm mà chưa đổi giá trị unique."""
    device = PushDevice.objects.create(user=user, fcm_token="fake-legacy-token", deleted_at=timezone.now())
    restored = configured_service().register(user, device.fcm_token, "QA", "agent")
    assert restored.pk == device.pk
    assert restored.deleted_at is None
    assert restored.deleted_by_id is None


def test_unconfigured_registration_does_not_write(user: Any) -> None:
    """Firebase chưa cấu hình bị từ chối trước khi ghi thiết bị."""
    service = configured_service()
    service.fcm_client.is_configured = Mock(return_value=False)
    with pytest.raises(BusinessRuleError):
        service.register(user, "fake-unconfigured-token", "QA", "agent")
    assert not PushDevice.objects.filter(fcm_token="fake-unconfigured-token").exists()


def test_device_string_does_not_expose_token(user: Any) -> None:
    """Nhãn log của thiết bị không tên dùng UUID thay vì một phần token."""
    device = PushDevice.objects.create(user=user, fcm_token="fake-private-device-token")
    assert str(device) == str(device.pk)
