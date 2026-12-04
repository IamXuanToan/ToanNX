"""Các mốc lịch Việt Nam và tính hợp lệ ngày/tháng nhuận."""

from datetime import date
from unittest.mock import patch

import pytest

from app.core.exceptions.validation_error import ValidationError
from app.workspace.models.reminder import Reminder
from app.workspace.services.lunar_calendar_service import LunarCalendarService
from app.workspace.services.reminder_service import ReminderService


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


@pytest.mark.parametrize(
    ("start", "recurrence", "month", "expected"),
    [
        (date(2023, 2, 20), "MONTHLY", None, date(2023, 3, 6)),
        (date(2023, 3, 7), "MONTHLY", None, date(2023, 4, 5)),
        (date(2023, 3, 7), "YEARLY", 2, date(2023, 4, 5)),
        (date(2023, 4, 5), "MONTHLY", None, date(2023, 4, 5)),
        (date(2023, 4, 6), "YEARLY", 2, date(2024, 3, 24)),
    ],
)
def test_first_full_moon_occurrence_without_hidden_fields(
    start: date, recurrence: str, month: int | None, expected: date
) -> None:
    """Rằm tháng/năm tìm kỳ đầu, kể cả rằm của tháng nhuận và ngày hiện tại."""
    payload = {"calendar_type": "LUNAR", "lunar_day": 15, "recurrence": recurrence, "due_date": start}
    if month is not None:
        payload["lunar_month"] = month
    result = LunarCalendarService().convert(payload)
    assert result["due_date"] == expected
    assert result["lunar_day"] == 15


def test_first_recurring_day_thirty_clamps_without_losing_original_input() -> None:
    """Ngày 30 vào tháng thiếu được nhắc ngày 29, dữ liệu đầu vào vẫn giữ ngày 30."""
    payload = {
        "calendar_type": "LUNAR",
        "lunar_day": 30,
        "recurrence": "MONTHLY",
        "due_date": date(2024, 2, 10),
    }
    result = LunarCalendarService().convert(payload)
    assert result["due_date"] == date(2024, 3, 9)
    assert result["lunar_day"] == 29
    assert payload["lunar_day"] == 30


def test_recurring_lunar_year_requires_month() -> None:
    """Ẩn năm không đồng nghĩa bỏ tháng của việc lặp hàng năm."""
    with pytest.raises(ValidationError):
        LunarCalendarService().convert({"calendar_type": "LUNAR", "lunar_day": 15, "recurrence": "YEARLY"})


@pytest.mark.parametrize("recurrence", ["MONTHLY", "YEARLY"])
def test_full_moon_repeats_in_both_regular_and_leap_months(recurrence: str) -> None:
    """Sau rằm tháng thường là rằm tháng nhuận, không phụ thuộc lựa chọn cờ nhuận cũ."""
    service = ReminderService()
    calendar = LunarCalendarService()
    current = Reminder(
        calendar_type="LUNAR",
        lunar_day=15,
        lunar_month=2,
        lunar_year=2023,
        lunar_is_leap_month=False,
        due_date=calendar.to_solar(15, 2, 2023),
        recurrence=recurrence,
    )
    leap = service._next_calendar_fields(current)
    assert leap["due_date"] == date(2023, 4, 5)
    assert leap["lunar_is_leap_month"] is True
    following = service._next_calendar_fields(Reminder(**leap, recurrence=recurrence))
    assert following["due_date"] == (date(2023, 5, 4) if recurrence == "MONTHLY" else date(2024, 3, 24))
