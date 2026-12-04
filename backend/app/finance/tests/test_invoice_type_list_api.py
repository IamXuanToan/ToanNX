"""Kiểm thử endpoint list danh mục invoice-types."""

from typing import Any, cast

import pytest

from app.finance.models.invoice_type import InvoiceType
from app.finance.permissions.invoice_type_permission import InvoiceTypePermission as P
from app.system.models.user import User
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/finance/invoice-types"
EXTRA: dict[str, Any] = {"semantic_code": "OTHER"}


def test_list_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Quyền đọc trả danh mục của mọi người tạo, không cần manage_all.

    Args:
        user: Tài khoản thường được cấp quyền đọc sau nhánh 403.
        login: Hàm trả client đã đăng nhập.
        client: Client chưa đăng nhập để kiểm 401.
    """
    own = InvoiceType.objects.create(owner=user, name="Của tôi", **EXTRA)
    foreign = InvoiceType.objects.create(owner=cast(User, UserFactory()), name="Người khác", **EXTRA)
    assert client.get(URL).status_code == 401
    assert login(user).get(URL).status_code == 403
    grant(user, P.READ)
    api = login(user)
    data = api.get(URL).json()
    assert data["success"] is True
    assert {row["id"] for row in data["data"]} == {str(own.pk), str(foreign.pk)}
    grant(user, P.MANAGE_ALL)
    assert str(foreign.pk) in {row["id"] for row in login(user).get(URL).json()["data"]}
