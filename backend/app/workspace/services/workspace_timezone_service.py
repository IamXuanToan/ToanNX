"""Tiện ích múi giờ IANA và khung giờ HH:MM cho cấu hình cá nhân trong Workspace."""

from datetime import date, datetime, time
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.utils import timezone as dj_timezone

from app.core.constants.defaults import DEFAULT_TIMEZONE


class WorkspaceTimezoneService:
    """Chuẩn hóa múi giờ `ZoneInfo` và chuyển đổi thời điểm theo cài đặt của owner."""

    def resolve_zone(self, timezone_name: str | None) -> ZoneInfo:
        """Trả `ZoneInfo` hợp lệ (lỗi tên múi giờ → lùi về `DEFAULT_TIMEZONE`).

        Args:
            timezone_name: Tên múi giờ IANA cần áp dụng cho ngày giờ cá nhân.

        Returns:
            ZoneInfo của múi giờ đã được phân giải, dùng múi giờ dự phòng khi cấu hình không hợp lệ.
        """
        candidate = (timezone_name or "").strip() or DEFAULT_TIMEZONE
        try:
            return ZoneInfo(candidate)
        except ZoneInfoNotFoundError:
            return ZoneInfo(DEFAULT_TIMEZONE)

    def is_valid_zone(self, timezone_name: str) -> bool:
        """Kiểm tra tên múi giờ IANA hợp lệ hay không.

        Args:
            timezone_name: Tên múi giờ IANA cần áp dụng cho ngày giờ cá nhân.

        Returns:
            True khi tên múi giờ được ZoneInfo hỗ trợ, ngược lại False.
        """
        candidate = (timezone_name or "").strip()
        if not candidate:
            return False
        try:
            ZoneInfo(candidate)
        except ZoneInfoNotFoundError:
            return False
        return True

    def local_today(self, timezone_name: str | None, *, now: datetime | None = None) -> date:
        """Ngày hiện tại theo múi giờ của owner.

        Args:
            timezone_name: Tên múi giờ IANA cần áp dụng cho ngày giờ cá nhân.
            now: Mốc thời gian hiện tại dùng để tính hạn và các cửa sổ xử lý. None để khởi tạo
                `dj_timezone.now`
                mặc định.

        Returns:
            Ngày hiện tại sau khi chuyển sang múi giờ IANA được yêu cầu.
        """
        current = now or dj_timezone.now()
        return current.astimezone(self.resolve_zone(timezone_name)).date()

    def local_now(self, timezone_name: str | None, *, now: datetime | None = None) -> datetime:
        """Thời điểm hiện tại theo múi giờ của owner.

        Args:
            timezone_name: Tên múi giờ IANA cần áp dụng cho ngày giờ cá nhân.
            now: Mốc thời gian hiện tại dùng để tính hạn và các cửa sổ xử lý. None để khởi tạo
                `dj_timezone.now`
                mặc định.

        Returns:
            Datetime có thông tin múi giờ địa phương được yêu cầu.
        """
        current = now or dj_timezone.now()
        return current.astimezone(self.resolve_zone(timezone_name))

    def parse_hhmm(self, slot: str) -> time | None:
        """Phân tích chuỗi `HH:MM` thành `datetime.time`; sai định dạng → None.

        Args:
            slot: Trường câu hỏi cần khớp giá trị từ câu trả lời của người dùng.

        Returns:
            Bản ghi time phù hợp điều kiện tra cứu, hoặc None khi không tìm thấy.
        """
        cleaned = (slot or "").strip()
        if len(cleaned) != 5 or cleaned[2] != ":":
            return None
        hh_str, mm_str = cleaned.split(":", 1)
        if not (hh_str.isdigit() and mm_str.isdigit()):
            return None
        hour, minute = int(hh_str), int(mm_str)
        if not (0 <= hour <= 23 and 0 <= minute <= 59):
            return None
        return time(hour=hour, minute=minute)

    def local_to_utc(self, target_date: date, target_time: time, timezone_name: str | None) -> datetime:
        """Đổi ngày + giờ địa phương sang datetime UTC.

        Args:
            target_date: Ngày mục tiêu cần tính lịch hoặc đối chiếu.
            target_time: Giờ địa phương cần chuyển đổi hoặc lên lịch.
            timezone_name: Tên múi giờ IANA cần áp dụng cho ngày giờ cá nhân.

        Returns:
            Datetime UTC tương ứng ngày và giờ địa phương đã cung cấp.
        """
        zone = self.resolve_zone(timezone_name)
        naive = datetime.combine(target_date, target_time)
        return naive.replace(tzinfo=zone).astimezone(dj_timezone.get_default_timezone())
