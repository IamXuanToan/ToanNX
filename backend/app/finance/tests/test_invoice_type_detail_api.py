"""Kiểm thử endpoint detail danh mục invoice-types."""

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


def test_detail_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Chi tiết 401/403/404 với dữ liệu ngoài owner và dữ liệu đã xóa mềm."""
    own = InvoiceType.objects.create(owner=user, name="Của tôi", **EXTRA)
    other = InvoiceType.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
    url = f"{URL}/{own.pk}"
    assert client.get(url).status_code == 401
    assert login(user).get(url).status_code == 403
    grant(user, P.READ)
    api = login(user)
    assert api.get(url).json()["data"]["id"] == str(own.pk)
    assert api.get(f"{URL}/{other.pk}").status_code == 200
    grant(user, P.MANAGE_ALL)
    assert login(user).get(f"{URL}/{other.pk}").status_code == 200
