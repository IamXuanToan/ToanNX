"""Kiểm gỡ thiết bị push và phạm vi chủ tài khoản qua API."""

from typing import Any

import pytest

from app.system.models.push_device import PushDevice
from app.system.permissions.push_device_permission import PushDevicePermission
from app.system.tests.factories.user_factory import UserFactory

pytestmark = pytest.mark.django_db
BASE = "/api/v1/system/notifications/devices"


def test_anonymous_cannot_unregister(client: Any) -> None:
    """Ẩn danh không được gỡ thiết bị."""
    assert client.delete(f"{BASE}/fake-token").status_code == 401


def test_missing_permission_cannot_unregister(user: Any, login: Any) -> None:
    """Có phiên nhưng thiếu quyền xóa bị từ chối."""
    assert login(user).delete(f"{BASE}/fake-token").status_code == 403


def test_unregister_only_current_owner(staff_with: Any, login: Any) -> None:
    """Có quyền gỡ vẫn chỉ xóa token hiện thuộc mình, không gỡ token của tài khoản khác."""
    actor = staff_with(PushDevicePermission.DELETE)
    own = PushDevice.objects.create(user=actor, fcm_token="fake-own-token")
    other = PushDevice.objects.create(user=UserFactory(), fcm_token="fake-other-token")
    api = login(actor)
    assert api.delete(f"{BASE}/{other.fcm_token}").status_code == 204
    assert PushDevice.objects.filter(pk=other.pk).exists()
    assert api.delete(f"{BASE}/{own.fcm_token}").status_code == 204
    assert not PushDevice.objects.filter(pk=own.pk).exists()
    assert api.delete(f"{BASE}/{own.fcm_token}").status_code == 204
