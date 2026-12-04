"""Kiểm các điểm vào xóa thư mục với phạm vi chủ sở hữu."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.attachment_folder import AttachmentFolder
from app.system.permissions.attachment_folder_permission import AttachmentFolderPermission as P
from app.system.permissions.attachment_permission import AttachmentPermission
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/system/attachments/folders"


class TestAttachmentFolderDeleteApi(BaseApiTestCase):
    """Cả DELETE mặc định và POST lựa chọn đều yêu cầu quyền xóa."""

    @pytest.mark.parametrize("custom", [False, True])
    def test_action_and_owner_scope(
        self, custom: bool, client: Any, user: Any, superuser: Any, login: Any
    ) -> None:
        """Từ chối mọi thay đổi ngoài quyền, cho quản lý tất cả xóa cây người khác.

        Args:
            custom: True dùng POST lựa chọn giữ tệp, False dùng DELETE mặc định.
            client: Client chưa đăng nhập.
            user: Thành viên nhận quyền theo từng bước.
            superuser: Chủ cây cần cách ly.
            login: Hàm tạo API client đã đăng nhập.
        """
        foreign = AttachmentFolder.objects.create(name="QA foreign", created_by=superuser)
        path = f"{URL}/{foreign.pk}" + ("/delete" if custom else "")
        body = {"delete_files": False} if custom else {}
        self.assert_unauthorized((client.post if custom else client.delete)(path, body, format="json"))
        grant(user, P.FOLDER_READ)
        api = login(user)
        call = api.post if custom else api.delete
        self.assert_forbidden(call(path, body, format="json"))
        grant(user, P.FOLDER_DELETE)
        self.assert_error(call(path, body, format="json"), 404, "NOT_FOUND")
        foreign.refresh_from_db()
        assert foreign.deleted_at is None
        grant(user, AttachmentPermission.FILE_MANAGE_ALL)
        response = call(path, body, format="json")
        if custom:
            assert self.assert_success(response)["count"] == 1
        else:
            assert response.status_code == 204
        foreign.refresh_from_db()
        assert foreign.deleted_at is not None
