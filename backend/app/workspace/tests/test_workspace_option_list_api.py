"""Kiểm thử endpoint list danh mục workspace-options."""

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


def test_list_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Danh mục dùng chung chỉ cần quyền đọc; không cần manage_all."""
    own = WorkspaceOption.objects.create(owner=user, name="Của tôi", **EXTRA)
    foreign = WorkspaceOption.objects.create(owner=cast(User, UserFactory()), name="Người khác", **EXTRA)
    assert client.get(URL).status_code == 401
    assert login(user).get(URL).status_code == 403
    grant(user, P.READ)
    api = login(user)
    data = api.get(URL).json()
    assert data["success"] is True
    assert {row["id"] for row in data["data"]} == {str(own.pk), str(foreign.pk)}
    grant(user, P.MANAGE_ALL)
    assert str(foreign.pk) in {row["id"] for row in login(user).get(URL).json()["data"]}


def test_list_only_page_badges_from_shared_catalog(user: Any, login: Any) -> None:
    """Lọc đúng nhóm nhãn, gồm mẫu do người khác tạo, không ghép danh mục nhóm khác."""
    entry = WorkspaceOption.objects.create(
        owner=cast(User, UserFactory()), kind="PAGE_BADGE", name="Nhãn chung"
    )
    WorkspaceOption.objects.create(owner=user, name="Nhóm khác", **EXTRA)
    grant(user, P.READ)
    response = login(user).get(URL, {"kind": "PAGE_BADGE"})
    assert response.status_code == 200
    assert [row["id"] for row in response.json()["data"]] == [str(entry.pk)]
