"""Kiểm thử endpoint create danh mục workspace-options."""

from typing import Any

import pytest

from app.system.tests.helpers.permission_helper import grant
from app.workspace.permissions.workspace_option_permission import WorkspaceOptionPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/workspace-options"
EXTRA: dict[str, Any] = {"kind": "ASSET_CATEGORY", "semantic_code": "OTHER"}


def test_create_validation_and_permissions(user: Any, client: Any, login: Any) -> None:
    """Đủ/tối thiểu/sai dữ liệu và các nhánh 401/403; owner do server quyết định.

    Args:
        user: Người dùng test được cấp đúng quyền CRUD của case.
        client: Client chưa đăng nhập để xác nhận nhánh 401.
        login: Helper tạo client xác thực bằng endpoint đăng nhập.
    """
    assert client.post(URL, {}, format="json").status_code == 401
    assert login(user).post(URL, {}, format="json").status_code == 403
    grant(user, P.CREATE)
    api = login(user)
    assert api.post(URL, {**EXTRA, "name": ""}, format="json").status_code == 400
    minimal = api.post(URL, {**EXTRA, "name": "Danh mục mới"}, format="json")
    assert minimal.status_code == 201
    assert minimal.json()["success"] is True
    assert minimal.json()["data"]["owner_id"] == str(user.pk)
    full = api.post(URL, {**EXTRA, "name": "Tên đầy đủ", "sort_order": 5, "is_active": False}, format="json")
    assert full.status_code == 201
    assert full.json()["data"]["is_active"] is False
    assert api.post(URL, {**EXTRA, "name": "danh mục mới"}, format="json").status_code == 409


def test_page_badge_name_limit(user: Any, login: Any, client: Any) -> None:
    """Nhãn dùng cùng quyền CRUD, giới hạn khớp nội dung sản phẩm 40 ký tự.

    Args:
        user: Người dùng test được cấp đúng quyền CRUD của case.
        login: Helper tạo client xác thực bằng endpoint đăng nhập.
        client: Client chưa đăng nhập để xác nhận nhánh 401.
    """
    payload = {"kind": "PAGE_BADGE", "name": "Nhãn mới"}
    assert client.post(URL, payload, format="json").status_code == 401
    assert login(user).post(URL, payload, format="json").status_code == 403
    grant(user, P.CREATE)
    api = login(user)
    assert api.post(URL, {**payload, "name": "N" * 41}, format="json").status_code == 400
    response = api.post(URL, {**payload, "name": "  " + "N" * 40 + "  "}, format="json")
    assert response.status_code == 201
    assert response.json()["data"]["name"] == "N" * 40
