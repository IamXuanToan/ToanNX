"""Kiểm thử endpoint delete danh mục invoice-types."""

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


def test_delete_permissions_for_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Quyền xóa áp dụng danh mục dùng chung, kể cả mục do người khác tạo.

    Args:
        user: Tài khoản thường được cấp quyền xóa theo từng bước.
        login: Hàm trả client đã đăng nhập.
        client: Client chưa đăng nhập để kiểm 401.
    """
    own = InvoiceType.objects.create(owner=user, name="Của tôi", **EXTRA)
    other = InvoiceType.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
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
