"""Biên Decimal hóa đơn: kiểm số quy đổi trước ghi DB và giữ chính xác số hợp lệ."""

from typing import Any

import pytest

from app.finance.models.invoice import Invoice
from app.finance.tests.helpers.invoice_test_helper import invoice_payload

pytestmark = pytest.mark.django_db
URL = "/api/v1/finance/invoices"


def test_create_rejects_converted_amount_outside_model_precision(superuser: Any, login: Any) -> None:
    """Tiền gốc và tỷ giá riêng lẻ hợp lệ nhưng tích tràn phải trả 400 và không tạo hóa đơn.

    Args:
        superuser: Tài khoản có quyền tạo hóa đơn.
        login: Hàm trả API client đã đăng nhập.
    """
    api = login(superuser)
    api.raise_request_exception = False
    payload = invoice_payload(
        superuser,
        original_amount="99999999999999.9900",
        exchange_rate="999999999999.999999",
    )
    response = api.post(URL, payload, format="json")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert "original_amount" in response.json()["error"]["details"]
    assert not Invoice.objects.exists()


def test_create_preserves_integer_above_javascript_safe_limit(superuser: Any, login: Any) -> None:
    """Lưu và trả đúng 9007199254740993, không đi qua float ở API.

    Args:
        superuser: Tài khoản có quyền tạo hóa đơn.
        login: Hàm trả API client đã đăng nhập.
    """
    response = login(superuser).post(
        URL,
        invoice_payload(
            superuser,
            original_amount="90071992547409.9300",
            original_tax_amount="0.0000",
            exchange_rate="100.000000",
        ),
        format="json",
    )
    assert response.status_code == 201
    assert response.json()["data"]["amount"] == "9007199254740993"
    assert response.json()["data"]["original_amount"] == "90071992547409.9300"
