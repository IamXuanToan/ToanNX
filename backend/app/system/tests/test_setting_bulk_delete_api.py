"""Cấu hình nội bộ không có endpoint xóa lô, kể cả với quản trị viên."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.setting import Setting

pytestmark = pytest.mark.django_db
URL = "/api/v1/system/settings/bulk-delete"


class TestSettingBulkDeleteApi(BaseApiTestCase):
    """Bảo vệ cài đặt khỏi thao tác xóa lô qua URL cũ."""

    def test_bulk_delete_unavailable_for_superuser(self, user: Any, login: Any) -> None:
        user.is_superuser = True
        user.save(update_fields=["is_superuser"])
        item = Setting.objects.create(key="protected_bulk_setting", value=True)
        response = login(user).post(URL, {"ids": [str(item.pk)]}, format="json")
        assert response.status_code == 404
        item.refresh_from_db()
        assert item.deleted_at is None

    def test_bulk_delete_unavailable_without_login(self, client: Any) -> None:
        assert client.post(URL, {"ids": []}, format="json").status_code == 404
