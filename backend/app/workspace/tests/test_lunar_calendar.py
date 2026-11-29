"""Các mốc lịch Việt Nam và tính hợp lệ ngày/tháng nhuận."""

from datetime import date
from unittest.mock import patch

import pytest

from app.core.exceptions.validation_error import ValidationError
from app.workspace.services.lunar_calendar_service import LunarCalendarService


@pytest.mark.parametrize(
    ("solar", "lunar"),
    [
        (date(2024, 2, 10), (1, 1, 2024, False)),
        (date(2025, 1, 29), (1, 1, 2025, False)),
        (date(2026, 2, 17), (1, 1, 2026, False)),
        (date(2023, 3, 22), (1, 2, 2023, True)),
        (date(1985, 1, 21), (1, 1, 1985, False)),
        (date(2004, 3, 21), (1, 2, 2004, True)),
    ],
)
def test_vietnamese_lunar_reference_dates(solar: date, lunar: tuple[int, int, int, bool]) -> None:
    """Ngày Tết và tháng nhuận chuyển đổi khớp hai chiều, kể cả khác lịch Trung Quốc."""
    calendar = LunarCalendarService()
    assert calendar.to_lunar(solar) == lunar
    assert calendar.to_solar(*lunar) == solar


def test_nonexistent_leap_month_and_day_are_rejected() -> None:
    """Không cho đổi tháng nhuận giả hoặc ngày 30 của tháng chỉ có 29 ngày."""
    calendar = LunarCalendarService()
    with pytest.raises(ValidationError):
        calendar.to_solar(1, 2, 2024, True)
    with pytest.raises(ValidationError):
        calendar.to_solar(30, 1, 2024)


def test_round_trip_across_years() -> None:
    """Đổi ngược ổn định quanh ranh giới năm và tháng trong toàn phạm vi hiện đại."""
    calendar = LunarCalendarService()
    for year in range(1901, 2101):
        for month in (1, 2, 6, 11, 12):
            solar = date(year, month, 15)
            assert calendar.to_solar(*calendar.to_lunar(solar)) == solar


def test_conversion_runs_without_network() -> None:
    """Cả hai chiều vẫn chạy khi mọi socket ra ngoài bị chặn."""
    with patch("socket.socket.connect", side_effect=AssertionError("Không được gọi mạng")):
        calendar = LunarCalendarService()
        assert calendar.to_solar(1, 1, 2026) == date(2026, 2, 17)
        assert calendar.to_lunar(date(2023, 3, 22)) == (1, 2, 2023, True)


@pytest.mark.parametrize("solar", [date(1899, 12, 31), date(2101, 1, 1)])
def test_library_range_is_reported_as_validation_error(solar: date) -> None:
    """Ngoài phạm vi thư viện trả lỗi nhập liệu, không làm phát sinh lỗi máy chủ."""
    with pytest.raises(ValidationError):
        LunarCalendarService().to_lunar(solar)
