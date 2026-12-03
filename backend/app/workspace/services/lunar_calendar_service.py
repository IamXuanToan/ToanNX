"""Adapter lịch Việt Nam UTC+7 dùng lunar-vn, chạy hoàn toàn nội bộ."""

from datetime import date
from typing import Any

from django.utils import timezone
from lunar_vn import LunarDate, lunar_to_solar, solar_to_lunar

from app.core.exceptions.validation_error import ValidationError
from app.workspace.models.reminder import Reminder


class LunarCalendarService:
    """Chuyển đổi hai chiều và kiểm tra ngày âm bằng phép đổi ngược."""

    def convert(self, data: dict[str, Any]) -> dict[str, Any]:
        """Xác thực ngày nguồn và trả đủ cặp âm/dương.

        Args:
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Dict kết quả gồm các khóa `due_date`, `lunar_day`, `lunar_month`, `lunar_year`,
            `lunar_is_leap_month`.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        if data["calendar_type"] == Reminder.CalendarType.SOLAR:
            if "due_date" not in data:
                raise ValidationError(details={"due_date": ["Vui lòng nhập ngày dương."]})
            solar = data["due_date"]
        else:
            recurrence = data.get("recurrence")
            required = ["lunar_day"]
            if recurrence != Reminder.Recurrence.MONTHLY:
                required.append("lunar_month")
            if recurrence not in (Reminder.Recurrence.MONTHLY, Reminder.Recurrence.YEARLY):
                required.append("lunar_year")
            for name in required:
                if name not in data:
                    raise ValidationError(details={name: ["Trường này bắt buộc khi chọn lịch âm."]})
            if "lunar_year" not in data or "lunar_month" not in data:
                solar = self._first_recurring_date(data)
            else:
                solar = self.resolve_date(data)
        day, month, year, leap = self.to_lunar(solar)
        return {
            "due_date": solar,
            "lunar_day": day,
            "lunar_month": month,
            "lunar_year": year,
            "lunar_is_leap_month": leap,
        }

    def _first_recurring_date(self, data: dict[str, Any]) -> date:
        """Tìm kỳ đầu từ ngày tham chiếu, tính cả tháng thường và nhuận mà không hỏi người dùng.

        Args:
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Ngày dương đầu tiên phù hợp quy tắc lặp của sự kiện âm lịch.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        start = data.get("due_date") or timezone.localdate(timezone=timezone.get_fixed_timezone(420))
        _, first_month, first_year, _ = self.to_lunar(start)
        monthly = data.get("recurrence") == Reminder.Recurrence.MONTHLY
        for year in range(first_year, 2101):
            months = (
                range(first_month if year == first_year else 1, 13) if monthly else (data["lunar_month"],)
            )
            for month in months:
                for leap in (False, True):
                    try:
                        due = self.resolve_date(
                            {**data, "lunar_month": month, "lunar_year": year, "lunar_is_leap_month": leap}
                        )
                    except ValidationError:
                        continue
                    if due >= start:
                        return due
        raise ValidationError(details={"lunar_day": ["Không tìm được kỳ âm lịch trong phạm vi 1900–2100."]})

    def resolve_date(self, data: dict[str, Any]) -> date:
        """Áp dụng chính sách lặp đã chọn, không tự đổi ngày âm nhập sai ở việc một lần.

        Args:
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Ngày dương tương ứng dữ liệu lịch đầu vào đã được kiểm tra.
        """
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
        """Giao việc chuyển đổi UTC+7 cho thư viện, không truy cập mạng.

        Args:
            solar: Cờ chọn lịch dương thay cho lịch âm.

        Returns:
            Tuple theo thứ tự (lunar.day, lunar.month, lunar.year, lunar.leap).

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        try:
            lunar = solar_to_lunar(solar, time_zone=7.0)
        except ValueError as exc:
            raise ValidationError(
                details={"due_date": ["Ngày dương phải nằm trong khoảng 1900–2100."]}
            ) from exc
        return lunar.day, lunar.month, lunar.year, lunar.leap

    def to_solar(self, day: int, month: int, year: int, leap: bool = False) -> date:
        """Đổi bằng thư viện và kiểm tra ngược để không chấp nhận ngày âm không tồn tại.

        Args:
            day: Ngày trong tháng theo loại lịch đầu vào đang xử lý.
            month: Tháng theo loại lịch đầu vào, kết hợp cờ tháng nhuận khi dùng lịch âm.
            year: Năm theo loại lịch của dữ liệu đầu vào đang xử lý.
            leap: Cờ xác định tháng nhuận âm lịch. Mặc định False.

        Returns:
            Đối tượng date dương lịch tương ứng ngày âm và trạng thái tháng nhuận đã chọn.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
            ValueError: Ngày âm không tồn tại
        """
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
