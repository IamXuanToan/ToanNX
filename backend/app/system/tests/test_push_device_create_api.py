"""Kiểm đăng ký/chuyển chủ thiết bị push qua API, không gọi Firebase thật."""

from typing import Any
from unittest.mock import Mock

import pytest

from app.system.models.push_device import PushDevice
from app.system.permissions.push_device_permission import PushDevicePermission
from app.system.services.fcm_client import FcmClient
from app.system.tests.factories.user_factory import UserFactory

pytestmark = pytest.mark.django_db
BASE = "/api/v1/system/notifications/devices"


@pytest.fixture(autouse=True)
def configured_firebase(monkeypatch: Any) -> None:
    """Mô phỏng cấu hình Firebase đủ nhưng không gọi gửi tin.

    Args:
        monkeypatch: Cơ chế thay phương thức trong phạm vi ca kiểm thử.
    """
    monkeypatch.setattr(FcmClient, "is_configured", Mock(return_value=True))


def test_anonymous_cannot_register(client: Any) -> None:
    """Ẩn danh không được đăng ký token."""
    assert client.post(BASE, {"fcm_token": "fake-token"}, format="json").status_code == 401


def test_missing_permission_cannot_register(user: Any, login: Any) -> None:
    """Có phiên nhưng thiếu quyền tạo bị từ chối."""
    assert login(user).post(BASE, {"fcm_token": "fake-token"}, format="json").status_code == 403


@pytest.mark.parametrize("payload", [{}, {"fcm_token": ""}, {"fcm_token": "x" * 501}])
def test_invalid_token_rejected(payload: dict[str, Any], staff_with: Any, login: Any) -> None:
    """Token thiếu/rỗng/quá dài không tạo bản ghi."""
    actor = staff_with(PushDevicePermission.CREATE)
    assert login(actor).post(BASE, payload, format="json").status_code == 400
    assert not PushDevice.objects.filter(user=actor).exists()


def test_upsert_and_transfer_owner(staff_with: Any, login: Any) -> None:
    """Đăng ký token đã có chuyển chủ, lần lặp cập nhật cùng ID và không lộ token trong response."""
    old = UserFactory()
    existing = PushDevice.objects.create(user=old, fcm_token="fake-transfer-token")
    actor = staff_with(PushDevicePermission.CREATE)
    api = login(actor)
    response = api.post(BASE, {"fcm_token": existing.fcm_token, "device_label": "QA browser"}, format="json")
    assert response.status_code == 201
    data = response.json()["data"]
    assert data["id"] == str(existing.pk)
    assert data["label"] == "QA browser"
    assert "fcm_token" not in data
    existing.refresh_from_db()
    assert existing.user_id == actor.pk
    again = api.post(BASE, {"fcm_token": existing.fcm_token, "device_label": "QA renamed"}, format="json")
    assert again.status_code == 201
    assert again.json()["data"]["id"] == str(existing.pk)
    assert PushDevice.objects.filter(fcm_token=existing.fcm_token).count() == 1
