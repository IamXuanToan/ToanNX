"""Fixture riêng của module Tài chính: không gọi SePay/Vietcombank/Firebase thật."""

from datetime import date
from decimal import Decimal
from typing import Any

import pytest

from app.finance.tests.helpers.finance_test_helper import FAKE_RATES


@pytest.fixture(autouse=True)
def _finance_settings(settings: Any) -> None:
    """Đặt SePay sandbox, Firebase/R2 đã tắt tại conftest gốc.

    Args:
        settings: Fixture settings được pytest hoàn lại sau ca kiểm.
    """
    settings.SEPAY_ENV = "sandbox"


@pytest.fixture(autouse=True)
def _fake_vietcombank(monkeypatch: Any) -> dict[date, Decimal]:
    """Thay client tỷ giá ngoài bằng bảng dữ liệu riêng của mỗi test.

    Args:
        monkeypatch: Fixture thay method và phục hồi sau ca kiểm.

    Returns:
        Bảng tỷ giá mutable để ca kiểm thêm/bớt dữ liệu giả.
    """
    rates = dict(FAKE_RATES)

    def fake(self: Any, currency_code: str, day: date) -> Decimal | None:
        """Đọc tỷ giá USD giả cho ngày được fixture khai.

        Args:
            self: Instance client bị thay method, không gọi mạng.
            currency_code: Mã tiền tệ cần tra.
            day: Ngày tra tỷ giá.

        Returns:
            Tỷ giá có trong bảng giả hoặc None khi không có dữ liệu/không phải USD.
        """
        return rates.get(day) if currency_code == "USD" else None

    monkeypatch.setattr(
        "app.system.services.vietcombank_rate_client.VietcombankRateClient.transfer_buy_rate", fake
    )
    return rates


@pytest.fixture(autouse=True)
def _without_seed_platforms(db: Any) -> None:
    """Bỏ nền tảng seed trong transaction test để từng ca tự dựng dữ liệu độc lập.

    Args:
        db: Fixture cho phép truy cập DB test local và rollback sau ca kiểm.
    """
    from app.finance.models.platform import Platform

    Platform.objects.all().delete()
