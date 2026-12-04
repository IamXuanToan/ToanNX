"""Fixture dùng chung cho module tests của `app.workspace`."""

from datetime import date
from decimal import Decimal
from typing import Any

import pytest

from app.system.models.currency import Currency


@pytest.fixture(autouse=True)
def _fake_vietcombank(monkeypatch: Any) -> None:
    """Chặn gọi HTTP Vietcombank thật trong test Workspace để chỉ đọc DB ExchangeRate.

    Args:
        monkeypatch: Fixture pytest để thay dependency trong phạm vi test rồi tự khôi phục.
    """

    def _none_rate(self: Any, currency_code: str, day: date) -> Decimal | None:
        """Trả không có tỷ giá để test không gọi HTTP Vietcombank thật.

        Args:
            currency_code: Mã tiền tệ cần đối chiếu.
            day: Ngày tham chiếu dùng khi chọn dữ liệu có hiệu lực.

        Returns:
            None để buộc service thử nhánh không lấy được tỷ giá từ API bên ngoài.
        """
        return None

    monkeypatch.setattr(
        "app.system.services.vietcombank_rate_client.VietcombankRateClient.transfer_buy_rate",
        _none_rate,
    )


@pytest.fixture
def vnd(db: Any) -> Currency:
    """Tiền tệ gốc VND.

    Args:
        db: Fixture kích hoạt quyền truy cập DB test cho việc tạo dữ liệu.

    Returns:
        Bản ghi Currency VND được seed trong DB test.
    """
    return Currency.objects.get(code="VND")


@pytest.fixture
def usd(db: Any) -> Currency:
    """Tiền tệ USD đã seed sẵn.

    Args:
        db: Fixture kích hoạt quyền truy cập DB test cho việc tạo dữ liệu.

    Returns:
        Bản ghi Currency USD được seed trong DB test.
    """
    return Currency.objects.get(code="USD")
