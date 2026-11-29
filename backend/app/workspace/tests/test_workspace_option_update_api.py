"""Kiểm thử endpoint update danh mục workspace-options."""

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


def test_update_permissions_for_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Có quyền sửa thì sửa danh mục dùng chung, không cần quyền sửa tài nguyên cha."""
    own = WorkspaceOption.objects.create(owner=user, name="Cũ", **EXTRA)
    other = WorkspaceOption.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
    url = f"{URL}/{own.pk}"
    assert client.patch(url, {"name": "Mới"}, format="json").status_code == 401
    assert login(user).patch(url, {"name": "Mới"}, format="json").status_code == 403
    grant(user, P.UPDATE)
    api = login(user)
    assert api.patch(url, {"name": ""}, format="json").status_code == 400
    response = api.patch(url, {"name": "Mới", "is_active": False}, format="json")
    assert response.status_code == 200
    assert response.json()["data"]["name"] == "Mới"
    assert api.patch(f"{URL}/{other.pk}", {"name": "Sửa danh mục chung"}, format="json").status_code == 200
    grant(user, P.MANAGE_ALL)
    assert login(user).patch(f"{URL}/{other.pk}", {"name": "Admin sửa"}, format="json").status_code == 200
