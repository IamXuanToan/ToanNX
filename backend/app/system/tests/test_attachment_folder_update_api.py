"""Kiểm quyền sửa thư mục của mình và quản lý tất cả."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.attachment_folder import AttachmentFolder
from app.system.permissions.attachment_folder_permission import AttachmentFolderPermission as P
from app.system.permissions.attachment_permission import AttachmentPermission
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/system/attachments/folders"


class TestAttachmentFolderUpdateApi(BaseApiTestCase):
    """Không suy ra quyền sửa từ quyền đọc hoặc từ việc biết ID."""

    def test_action_and_owner_scope(self, client: Any, user: Any, superuser: Any, login: Any) -> None:
        """401/403 trước truy cập; chủ khác bị 404 tới khi có manage_all.

        Args:
            client: Client chưa đăng nhập.
            user: Thành viên nhận từng quyền thao tác.
            superuser: Chủ bản ghi cần cách ly.
            login: Hàm tạo API client đã đăng nhập.
        """
        foreign = AttachmentFolder.objects.create(name="QA foreign", created_by=superuser)
        path = f"{URL}/{foreign.pk}"
        self.assert_unauthorized(client.patch(path, {"name": "QA changed"}, format="json"))
        grant(user, P.FOLDER_READ)
        api = login(user)
        self.assert_forbidden(api.patch(path, {"name": "QA changed"}, format="json"))
        grant(user, P.FOLDER_UPDATE)
        self.assert_error(api.patch(path, {"name": "QA changed"}, format="json"), 404, "NOT_FOUND")
        foreign.refresh_from_db()
        assert foreign.name == "QA foreign"
        grant(user, AttachmentPermission.FILE_MANAGE_ALL)
        data = self.assert_success(api.patch(path, {"name": "QA changed"}, format="json"))
        assert data["name"] == "QA changed"
        assert data["created_by_id"] == str(superuser.pk)
