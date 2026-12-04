"""Đối chiếu dùng snapshot prefetch, không tạo N+1 hoặc cộng giao dịch đã xóa."""

from datetime import date
from decimal import Decimal
from typing import Any

import pytest
from django.utils import timezone

from app.finance.models.income import Income
from app.finance.models.invoice import Invoice
from app.finance.repositories.invoice_repository import InvoiceRepository
from app.finance.serializers.responses.invoice_response_serializer import InvoiceResponseSerializer
from app.finance.services.invoice_service import InvoiceService
from app.finance.tests.helpers.finance_test_helper import currency

pytestmark = pytest.mark.django_db


def _linked_invoice(owner: Any) -> Invoice:
    """Tạo chứng từ cùng một giao dịch sống và một giao dịch xóa mềm.

    Args:
        owner: Chủ hóa đơn/giao dịch trong DB test.

    Returns:
        Hóa đơn chưa prefetch, đủ dữ liệu để kiểm phép đối chiếu.
    """
    vnd = currency("VND")
    invoice = Invoice.objects.create(
        owner=owner,
        doc_type=Invoice.DocType.OTHER,
        issuer="QA reconciliation",
        issued_on=date(2026, 12, 3),
        currency=vnd,
        original_amount=Decimal("110"),
        original_tax_amount=Decimal("10"),
        amount=Decimal("110"),
        tax_amount=Decimal("10"),
    )
    for deleted in (False, True):
        income = Income.objects.create(
            owner=owner,
            source=Income.Source.MANUAL,
            currency=vnd,
            received_at=timezone.now(),
            received_date=date(2026, 12, 3),
            amount=Decimal("90"),
            tax_withheld=True,
            tax_amount=Decimal("10"),
            gross_amount=Decimal("100"),
        )
        invoice.incomes.add(income)
        if deleted:
            income.mark_deleted(actor=owner)
            income.save(update_fields=["deleted_at", "deleted_by"])
    return invoice


@pytest.mark.parametrize("prefetch", [False, True])
def test_reconciliation_uses_prefetch_without_extra_queries(
    superuser: Any, django_assert_num_queries: Any, prefetch: bool
) -> None:
    """Cùng kết quả với/không prefetch, chỉ query quan hệ khi chưa tải.

    Args:
        superuser: Chủ fixture.
        django_assert_num_queries: Context đo SQL thật từ pytest-django.
        prefetch: Tải qua repository để dùng lại cache quan hệ khi True.
    """
    record = _linked_invoice(superuser)
    repository = InvoiceRepository()
    if prefetch:
        record = repository.get_queryset().get(pk=record.pk)
    service = InvoiceService(repository=repository)
    with django_assert_num_queries(0 if prefetch else 1):
        result = service.reconciliation(record)
    assert result["income_count"] == Decimal(1)
    assert result["income_amount"] == Decimal("90")
    assert result["gross_difference"] == Decimal("10")
    assert result["tax_difference"] == Decimal(0)


def test_response_reuses_reconciliation_without_queries(
    superuser: Any, django_assert_num_queries: Any
) -> None:
    """Response giữ kiểu count integer, các số tiền là chuỗi và không query lại.

    Args:
        superuser: Chủ fixture.
        django_assert_num_queries: Context đo SQL thật.
    """
    record = _linked_invoice(superuser)
    record = InvoiceRepository().get_queryset().get(pk=record.pk)
    with django_assert_num_queries(0):
        data = InvoiceResponseSerializer().get_reconciliation(record)
    assert data == {
        "income_count": 1,
        "income_amount": "90",
        "income_tax_amount": "10",
        "income_gross_amount": "100",
        "gross_difference": "10",
        "tax_difference": "0",
    }
