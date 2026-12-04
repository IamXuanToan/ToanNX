"""Kiểm thử endpoint cập nhật cấu hình hệ thống: PATCH /api/v1/system/settings/{id}."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.constants.setting_key import SettingKey
from app.system.models.attachment import Attachment
from app.system.models.setting import Setting
from app.system.models.user import User

pytestmark = pytest.mark.django_db
URL = "/api/v1/system/settings"


class TestSettingUpdateApi(BaseApiTestCase):
    """Kiểm thử PATCH /api/v1/system/settings/{id}."""

    def test_update_setting_value_success(self, superuser: User, login: Any) -> None:
        """Cập nhật giá trị cấu hình thành công."""
        setting = Setting.objects.get(key="auth_google_enabled")
        res = login(superuser).patch(f"{URL}/{setting.pk}", {"value": False}, format="json")
        data = self.assert_success(res, 200)
        assert data["value"] is False
        setting.refresh_from_db()
        assert setting.value is False

    def test_update_unauthenticated_rejected(self, client: Any) -> None:
        """Khách chưa đăng nhập bị 401."""
        setting = Setting.objects.get(key="auth_google_enabled")
        res = client.patch(f"{URL}/{setting.pk}", {"value": False}, format="json")
        self.assert_unauthorized(res)

    def test_update_forbidden_without_permission(self, user: User, login: Any) -> None:
        """Người dùng thường thiếu quyền system.setting.update bị 403."""
        setting = Setting.objects.get(key="auth_google_enabled")
        res = login(user).patch(f"{URL}/{setting.pk}", {"value": False}, format="json")
        self.assert_forbidden(res)

    def test_feedback_avatar_public_reference_and_validation(
        self, superuser: User, login: Any, client: Any
    ) -> None:
        """Chỉ nhận ảnh công khai, cấu hình thô không lộ trong API public."""
        setting = Setting.objects.get(key=SettingKey.PUBLIC_FEEDBACK_CONFIG)
        image = Attachment.objects.create(
            created_by=superuser,
            file="attachments/avatar.png",
            original_name="avatar.png",
            content_type="image/png",
            size=10,
            checksum="a" * 64,
        )
        api = login(superuser)
        response = api.patch(
            f"{URL}/{setting.pk}", {"value": {"avatar_id": str(image.pk)}, "is_public": True}, format="json"
        )
        self.assert_success(response)
        setting.refresh_from_db()
        assert setting.is_public is False
        public = client.get("/api/v1/system/settings/public").json()["data"]["settings"]
        assert SettingKey.PUBLIC_FEEDBACK_CONFIG not in public
        assert public[SettingKey.PUBLIC_FEEDBACK_AVATAR_URL].endswith("/attachments/avatar.png")
        image.visibility = Attachment.Visibility.PRIVATE
        image.save(update_fields=["visibility"])
        self.assert_error(
            api.patch(f"{URL}/{setting.pk}", {"value": {"avatar_id": str(image.pk)}}, format="json"), 400
        )
        self.assert_error(
            api.patch(f"{URL}/{setting.pk}", {"value": {"avatar_id": "bad"}}, format="json"), 400
        )
        self.assert_error(
            api.patch(
                f"{URL}/{setting.pk}", {"value": {"external_url": "https://example.com"}}, format="json"
            ),
            400,
        )
