"""Kiểm thử endpoint delete danh mục workspace-options."""

from typing import Any, cast

import pytest

from app.system.models.user import User
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.workspace_option import WorkspaceOption
from app.workspace.permissions.workspace_option_permission import WorkspaceOptionPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/workspace-options"
EXTRA: dict[str, Any] = {"kind": "ASSET_CATEGORY", "semantic_code": "OTHER"}


def test_delete_permissions_for_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Quyền DELETE xóa mềm cả mục người khác tạo; gọi lại mục đã xóa nhận 404.

    Args:
        user: Người dùng test được cấp đúng quyền CRUD của case.
        login: Helper tạo client xác thực bằng endpoint đăng nhập.
        client: Client chưa đăng nhập để xác nhận nhánh 401.
    """
    own = WorkspaceOption.objects.create(owner=user, name="Của tôi", **EXTRA)
    other = WorkspaceOption.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
    url = f"{URL}/{own.pk}"
    assert client.delete(url).status_code == 401
    assert login(user).delete(url).status_code == 403
    grant(user, P.DELETE)
    api = login(user)
    assert api.delete(f"{URL}/{other.pk}").status_code == 204
    assert api.delete(url).status_code == 204
    own.refresh_from_db()
    assert own.deleted_at is not None
    grant(user, P.MANAGE_ALL)
    assert login(user).delete(f"{URL}/{other.pk}").status_code == 404


def test_delete_shared_page_badge(user: Any, login: Any, client: Any) -> None:
    """Nhãn mẫu dùng chung xóa mềm theo quyền; không giới hạn người tạo.

    Args:
        user: Người dùng test được cấp đúng quyền CRUD của case.
        login: Helper tạo client xác thực bằng endpoint đăng nhập.
        client: Client chưa đăng nhập để xác nhận nhánh 401.
    """
    entry = WorkspaceOption.objects.create(
        owner=cast(User, UserFactory()), kind="PAGE_BADGE", name="Mẫu cần xóa"
    )
    url = f"{URL}/{entry.pk}"
    assert client.delete(url).status_code == 401
    assert login(user).delete(url).status_code == 403
    grant(user, P.DELETE)
    assert login(user).delete(url).status_code == 204
    entry.refresh_from_db()
    assert entry.deleted_at is not None
