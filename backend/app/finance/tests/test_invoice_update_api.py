"""Hóa đơn giữ nguyên tiền, ghi chú và liên kết khi snapshot tính ra bị tràn precision."""

from decimal import Decimal
from typing import Any

import pytest

from app.finance.models.invoice import Invoice
from app.finance.tests.helpers.invoice_test_helper import invoice_payload

pytestmark = pytest.mark.django_db
URL = "/api/v1/finance/invoices"


def test_update_rejects_overflow_without_committing_changes(superuser: Any, login: Any) -> None:
    """PATCH tràn phải trả lỗi ô tiền và rollback toàn bộ, gồm ghi chú gửi kèm.

    Args:
        superuser: Chủ hóa đơn đang sửa.
        login: Hàm trả API client đã đăng nhập.
    """
    api = login(superuser)
    payload = invoice_payload(superuser, note="QA original")
    created = api.post(URL, payload, format="json")
    assert created.status_code == 201
    record = Invoice.objects.get(pk=created.json()["data"]["id"])
    file_ids = list(record.attachments.values_list("pk", flat=True))
    api.raise_request_exception = False
    response = api.patch(
        f"{URL}/{record.pk}",
        {
            "original_amount": "99999999999999.9900",
            "exchange_rate": "999999999999.999999",
            "note": "QA must rollback",
        },
        format="json",
    )
    assert response.status_code == 400
    assert "original_amount" in response.json()["error"]["details"]
    record.refresh_from_db()
    assert record.note == "QA original"
    assert record.original_amount == Decimal("10.0000")
    assert record.amount == Decimal("250000")
    assert list(record.attachments.values_list("pk", flat=True)) == file_ids
