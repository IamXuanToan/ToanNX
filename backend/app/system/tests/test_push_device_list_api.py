"""Kiểm danh sách push chỉ thuộc tài khoản hiện tại và không lộ token."""

from typing import Any

import pytest
from django.utils import timezone

from app.system.models.push_device import PushDevice
from app.system.permissions.push_device_permission import PushDevicePermission
from app.system.tests.factories.user_factory import UserFactory

pytestmark = pytest.mark.django_db
BASE = "/api/v1/system/notifications/devices"


def test_anonymous_cannot_list(client: Any) -> None:
    """Ẩn danh không đọc được thiết bị."""
    assert client.get(BASE).status_code == 401


def test_missing_permission_cannot_list(user: Any, login: Any) -> None:
    """Có phiên nhưng thiếu quyền đọc bị từ chối."""
    assert login(user).get(BASE).status_code == 403


def test_list_only_active_owned_devices(staff_with: Any, login: Any) -> None:
    """Danh sách bỏ thiết bị người khác, đã tắt/xóa và không trả token."""
    actor = staff_with(PushDevicePermission.READ)
    own = PushDevice.objects.create(user=actor, fcm_token="fake-active-token")
    PushDevice.objects.create(user=actor, fcm_token="fake-inactive-token", is_active=False)
    PushDevice.objects.create(user=actor, fcm_token="fake-deleted-token", deleted_at=timezone.now())
    PushDevice.objects.create(user=UserFactory(), fcm_token="fake-other-token")
    response = login(actor).get(BASE)
    assert response.status_code == 200
    data = response.json()["data"]
    assert [row["id"] for row in data] == [str(own.pk)]
    assert "fcm_token" not in data[0]
