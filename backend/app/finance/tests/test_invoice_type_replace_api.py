"""Thay loại hóa đơn không được vượt quyền sửa hóa đơn."""

from datetime import date
from typing import Any

import pytest

from app.finance.models.invoice import Invoice
from app.finance.models.invoice_type import InvoiceType
from app.finance.permissions.invoice_permission import InvoicePermission
from app.finance.permissions.invoice_type_permission import InvoiceTypePermission as P
from app.finance.tests.helpers.finance_test_helper import currency
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db


def test_replace_checks_invoice_permission(user: Any, login: Any) -> None:
    """Thay loại cần quyền sửa hóa đơn, thiếu quyền không làm mất loại nguồn.

    Args:
        user: Chủ hóa đơn được cấp quyền theo từng bước.
        login: Hàm trả client đã đăng nhập.
    """
    old = InvoiceType.objects.create(owner=user, name="Loại cũ", semantic_code="OTHER")
    new = InvoiceType.objects.create(owner=user, name="Hợp đồng mới", semantic_code="CONTRACT")
    invoice = Invoice.objects.create(
        owner=user,
        doc_type="OTHER",
        doc_type_ref=old,
        issuer="Bên A",
        issued_on=date(2026, 1, 1),
        currency=currency("VND"),
        original_amount=0,
        amount=0,
    )
    grant(user, P.DELETE, P.UPDATE)
    url = f"/api/v1/finance/invoice-types/{old.pk}/replace"
    assert login(user).post(url, {"replacement_id": str(new.pk)}, format="json").status_code == 403
    grant(user, InvoicePermission.UPDATE)
    response = login(user).post(url, {"replacement_id": str(new.pk)}, format="json")
    assert response.status_code == 200, response.content
    invoice.refresh_from_db()
    assert invoice.doc_type == "CONTRACT" and invoice.doc_type_ref_id == new.pk
