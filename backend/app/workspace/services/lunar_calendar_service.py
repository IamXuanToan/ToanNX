"""Adapter lịch Việt Nam UTC+7 dùng lunar-vn, chạy hoàn toàn nội bộ."""

from datetime import date
from typing import Any

from lunar_vn import LunarDate, lunar_to_solar, solar_to_lunar

from app.core.exceptions.validation_error import ValidationError
from app.workspace.models.reminder import Reminder


class LunarCalendarService:
    """Chuyển đổi hai chiều và kiểm tra ngày âm bằng phép đổi ngược."""

    def convert(self, data: dict[str, Any]) -> dict[str, Any]:
        """Xác thực ngày nguồn và trả đủ cặp âm/dương."""
        if data["calendar_type"] == Reminder.CalendarType.SOLAR:
            if "due_date" not in data:
                raise ValidationError(details={"due_date": ["Vui lòng nhập ngày dương."]})
            solar = data["due_date"]
        else:
            for name in ("lunar_day", "lunar_month", "lunar_year"):
                if name not in data:
                    raise ValidationError(details={name: ["Trường này bắt buộc khi chọn lịch âm."]})
            solar = self.resolve_date(data)
        day, month, year, leap = self.to_lunar(solar)
        return {
            "due_date": solar,
            "lunar_day": day,
            "lunar_month": month,
            "lunar_year": year,
            "lunar_is_leap_month": leap,
        }

    def resolve_date(self, data: dict[str, Any]) -> date:
        """Áp dụng chính sách lặp đã chọn, không tự đổi ngày âm nhập sai ở việc một lần."""
        day, month, year = (int(data[name]) for name in ("lunar_day", "lunar_month", "lunar_year"))
        leap = bool(data.get("lunar_is_leap_month", False))
        recurring = data.get("recurrence") in (Reminder.Recurrence.MONTHLY, Reminder.Recurrence.YEARLY)
        days = [day]
        if (
            recurring
            and day == 30
            and (data.get("lunar_missing_day_policy") or Reminder.MissingDayPolicy.LAST_DAY)
            == Reminder.MissingDayPolicy.LAST_DAY
        ):
            days.append(29)
        for candidate in days:
            try:
                return self.to_solar(candidate, month, year, leap)
            except ValidationError:
                continue
        return self.to_solar(day, month, year, leap)

    def to_lunar(self, solar: date) -> tuple[int, int, int, bool]:
        """Giao việc chuyển đổi UTC+7 cho thư viện, không truy cập mạng."""
        try:
            lunar = solar_to_lunar(solar, time_zone=7.0)
        except ValueError as exc:
            raise ValidationError(
                details={"due_date": ["Ngày dương phải nằm trong khoảng 1900–2100."]}
            ) from exc
        return lunar.day, lunar.month, lunar.year, lunar.leap

    def to_solar(self, day: int, month: int, year: int, leap: bool = False) -> date:
        """Đổi bằng thư viện và kiểm tra ngược để không chấp nhận ngày âm không tồn tại."""
        try:
            result = lunar_to_solar(LunarDate(day, month, year, leap), time_zone=7.0)
            lunar = solar_to_lunar(result, time_zone=7.0)
            if (lunar.day, lunar.month, lunar.year, lunar.leap) != (day, month, year, leap):
                raise ValueError("Ngày âm không tồn tại")
        except ValueError as exc:
            raise ValidationError(
                details={"lunar_day": ["Ngày âm hoặc tháng nhuận không tồn tại trong phạm vi 1900–2100."]}
            ) from exc
        return result
