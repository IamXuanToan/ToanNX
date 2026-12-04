"""Kiểm hồi quy đồng bộ tiền ủng hộ sang thu nhập đã chỉnh khấu trừ nhập tay."""

from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any

import pytest

from app.finance.models.income import Income
from app.finance.services.income_service import IncomeService
from app.finance.tests.helpers.finance_test_helper import currency, make_platform

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("withheld", [True, False])
def test_changed_donation_preserves_manual_tax_and_updates_gross(user: Any, withheld: bool) -> None:
    """Tiền thực nhận đổi phải cập nhật gross trong khi vẫn giữ khấu trừ người dùng nhập."""
    tax = Decimal("10") if withheld else Decimal(0)
    platform = make_platform(user, "donation-sync", "Ủng hộ QA")
    income = Income.objects.create(
        owner=user,
        source=Income.Source.SEPAY,
        sepay_id="donation-sync-1",
        currency=currency("VND"),
        platform=platform,
        is_platform_locked=True,
        received_at=datetime(2026, 12, 1, 10, tzinfo=UTC),
        received_date=date(2026, 12, 1),
        amount=Decimal("100"),
        original_amount=Decimal("100"),
        is_tax_manual=True,
        tax_withheld=withheld,
        tax_rate=Decimal("10") if withheld else Decimal(0),
        tax_amount=tax,
        gross_amount=Decimal("100") + tax,
    )
    updated = IncomeService().record_donation_income(
        user, "donation-sync-1", datetime(2026, 12, 2, 10, tzinfo=UTC), "Cập nhật ủng hộ", Decimal("200")
    )
    assert updated.pk == income.pk
    assert updated.amount == Decimal("200")
    assert updated.tax_amount == tax
    assert updated.is_tax_manual is True
    assert updated.gross_amount == Decimal("200") + tax
    assert updated.platform_id == platform.pk
