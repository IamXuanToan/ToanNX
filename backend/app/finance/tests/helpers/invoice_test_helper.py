"""Payload hóa đơn với chứng từ giả, không đọc file hay dịch vụ bên ngoài."""

from typing import Any

from app.core.tests.test_list_query_count import segno_png
from app.finance.tests.helpers.finance_test_helper import currency
from app.system.services.attachment_service import AttachmentService


def invoice_payload(owner: Any, **overrides: Any) -> dict[str, Any]:
    """Dựng hóa đơn USD dùng tỷ giá nhập tay và một ảnh chứng từ QA.

    Args:
        owner: Tài khoản tạo file trong DB test.
        **overrides: Giá trị thay thế cho các trường payload mặc định.

    Returns:
        Payload API dùng chuỗi Decimal và UUID file vừa tạo.
    """
    file = AttachmentService().create_generated(owner, segno_png(), "qa-invoice-precision.png")
    return {
        "doc_type": "INVOICE",
        "number": "QA-DECIMAL",
        "issuer": "QA precision",
        "issued_on": "2026-12-03",
        "currency_id": str(currency("USD").pk),
        "original_amount": "10.00",
        "original_tax_amount": "1.00",
        "rate_source": "MANUAL",
        "exchange_rate": "25000.000000",
        "attachment_ids": [str(file.pk)],
        **overrides,
    }
