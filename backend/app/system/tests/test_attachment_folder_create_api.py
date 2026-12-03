"""Kiểm ranh giới quyền tạo thư mục và quyền đọc cha."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.attachment_folder import AttachmentFolder
from app.system.permissions.attachment_folder_permission import AttachmentFolderPermission as P
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/system/attachments/folders"


class TestAttachmentFolderCreateApi(BaseApiTestCase):
    """Chỉ quyền tạo mới cho tạo gốc; tạo con còn cần đọc được cha."""

    def test_authentication_and_action_permission(self, client: Any, user: Any, login: Any) -> None:
        """Từ chối khách và người chỉ có quyền đọc trước khi tạo dữ liệu.

        Args:
            client: HTTP client chưa đăng nhập.
            user: Thành viên chưa có quyền thư mục.
            login: Hàm tạo API client cho người dùng.
        """
        self.assert_unauthorized(client.post(URL, {"name": "QA denied"}, format="json"))
        grant(user, P.FOLDER_READ)
        self.assert_forbidden(login(user).post(URL, {"name": "QA denied"}, format="json"))
        assert not AttachmentFolder.objects.filter(name="QA denied").exists()

    def test_create_only_root_and_parent_read_boundary(self, user: Any, login: Any) -> None:
        """Quyền tạo gốc không tự cấp quyền đọc thư mục cha.

        Args:
            user: Chủ cây cần tạo.
            login: Hàm tạo API client cho người dùng.
        """
        grant(user, P.FOLDER_CREATE)
        api = login(user)
        root = self.assert_success(api.post(URL, {"name": "QA root"}, format="json"), 201)
        self.assert_forbidden(api.post(URL, {"name": "QA child", "parent_id": root["id"]}, format="json"))
        grant(user, P.FOLDER_READ)
        child = self.assert_success(
            api.post(URL, {"name": "QA child", "parent_id": root["id"]}, format="json"), 201
        )
        assert child["parent_id"] == root["id"]
        assert child["created_by_id"] == str(user.pk)
