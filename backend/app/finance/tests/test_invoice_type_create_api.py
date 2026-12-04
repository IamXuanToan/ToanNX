"""Kiểm thử endpoint create danh mục invoice-types."""

from typing import Any

import pytest

from app.finance.permissions.invoice_type_permission import InvoiceTypePermission as P
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/finance/invoice-types"
EXTRA: dict[str, Any] = {"semantic_code": "OTHER"}


def test_create_validation_and_permissions(user: Any, client: Any, login: Any) -> None:
    """Kiểm dữ liệu đủ/tối thiểu/sai và nguồn tạo do server quyết định.

    Args:
        user: Tài khoản thường dùng kiểm quyền tạo.
        client: Client chưa đăng nhập để kiểm 401.
        login: Hàm trả client đã đăng nhập.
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
