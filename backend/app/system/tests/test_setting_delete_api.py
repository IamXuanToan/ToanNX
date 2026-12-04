"""Không xóa cấu hình nội bộ qua API, kể cả khi có toàn quyền."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.setting import Setting

pytestmark = pytest.mark.django_db


class TestSettingDeleteApi(BaseApiTestCase):
    """Bản ghi cấu hình phải được giữ nguyên sau yêu cầu DELETE."""

    def test_superuser_cannot_delete(self, user: Any, login: Any) -> None:
        user.is_superuser = True
        user.save(update_fields=["is_superuser"])
        item = Setting.objects.create(key="protected_setting", value=60)
        response = login(user).delete(f"/api/v1/system/settings/{item.pk}")
        assert response.status_code == 403
        item.refresh_from_db()
        assert item.deleted_at is None
