"""Kiểm thử endpoint bulk_update danh mục workspace-options."""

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


def test_bulk_update_is_atomic(user: Any, login: Any, client: Any) -> None:
    """Không cập nhật một phần khi lô có tài nguyên không tồn tại."""
    own = WorkspaceOption.objects.create(owner=user, name="Của tôi", **EXTRA)
    other = WorkspaceOption.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
    url = URL + "/bulk-update"
    payload = {"ids": [str(own.pk)], "is_active": False}
    assert client.post(url, payload, format="json").status_code == 401
    assert login(user).post(url, payload, format="json").status_code == 403
    grant(user, P.UPDATE)
    api = login(user)
    assert (
        api.post(
            url, {**payload, "ids": [str(own.pk), "ffffffff-ffff-ffff-ffff-ffffffffffff"]}, format="json"
        ).status_code
        == 404
    )
    own.refresh_from_db()
    assert own.is_active is True

    shared = {**payload, "ids": [str(own.pk), str(other.pk)]}
    # Quyền danh mục áp dụng cả mục do người khác tạo.
    assert api.post(url, shared, format="json").json()["data"]["count"] == 2
