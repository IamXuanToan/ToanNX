"""Seed danh mục nền tảng dùng chung không nhân đôi theo người dùng."""

from typing import Any

import pytest

from app.finance.models.platform import Platform
from app.finance.permissions.platform_permission import PlatformPermission as P
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/finance/platforms/seed-defaults"


def test_seed_shared_catalog_once(user: Any, login: Any, client: Any) -> None:
    """Cần quyền tạo; người thứ hai dùng lại bộ mẫu thay vì tạo bản sao riêng."""
    assert client.post(URL, {}, format="json").status_code == 401
    assert login(user).post(URL, {}, format="json").status_code == 403
    grant(user, P.CREATE)
    first = login(user).post(URL, {}, format="json")
    assert first.status_code == 200
    count = Platform.objects.filter(deleted_at__isnull=True).count()
    other = UserFactory()
    grant(other, P.CREATE)
    second = login(other).post(URL, {}, format="json")
    assert second.status_code == 200
    assert second.json()["data"]["created"] == 0
    assert Platform.objects.filter(deleted_at__isnull=True).count() == count
