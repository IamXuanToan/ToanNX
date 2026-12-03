"""Kiểm quyền đọc và phạm vi danh sách thư mục."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.attachment_folder import AttachmentFolder
from app.system.permissions.attachment_folder_permission import AttachmentFolderPermission as P
from app.system.permissions.attachment_permission import AttachmentPermission
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/system/attachments/folders"


class TestAttachmentFolderListApi(BaseApiTestCase):
    """Manage_all mở phạm vi nhưng không cấp ngầm quyền đọc endpoint."""

    def test_authentication_and_read_permission(self, client: Any, user: Any, login: Any) -> None:
        """Không tiết lộ danh sách khi chưa xác thực hoặc thiếu quyền đọc.

        Args:
            client: Client chưa đăng nhập.
            user: Thành viên chỉ được quản lý phạm vi file.
            login: Hàm tạo API client đã đăng nhập.
        """
        self.assert_unauthorized(client.get(URL))
        grant(user, AttachmentPermission.FILE_MANAGE_ALL)
        self.assert_forbidden(login(user).get(URL))

    def test_owner_and_manage_all_scope(self, user: Any, superuser: Any, login: Any) -> None:
        """Quyền đọc chỉ trả cây của mình; quản lý tất cả cho lọc cây người khác.

        Args:
            user: Thành viên nhận quyền đọc rồi mở rộng phạm vi.
            superuser: Chủ cây thứ hai.
            login: Hàm tạo API client đã đăng nhập.
        """
        own = AttachmentFolder.objects.create(name="QA own", created_by=user)
        foreign = AttachmentFolder.objects.create(name="QA foreign", created_by=superuser)
        grant(user, P.FOLDER_READ)
        api = login(user)
        assert [row["id"] for row in self.assert_success(api.get(URL))] == [str(own.pk)]
        grant(user, AttachmentPermission.FILE_MANAGE_ALL)
        data = self.assert_success(api.get(URL, {"scope": "OTHERS"}))
        assert [row["id"] for row in data] == [str(foreign.pk)]
        assert data[0]["file_count"] == 0
