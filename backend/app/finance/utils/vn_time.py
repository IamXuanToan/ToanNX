"""Giờ Việt Nam: SePay gửi `YYYY-MM-DD HH:mm:ss` giờ VN không kèm múi giờ; báo cáo/thuế/tỷ giá theo
ngày VN."""

from datetime import date, datetime
from zoneinfo import ZoneInfo

from app.finance.constants.finance_defaults import FINANCE_TIMEZONE

VN_TZ = ZoneInfo(FINANCE_TIMEZONE)
SEPAY_DATETIME_FORMAT = "%Y-%m-%d %H:%M:%S"


def parse_sepay_datetime(value: object) -> datetime | None:
    """Đọc thời gian ngân hàng theo múi giờ Việt Nam.

    Args:
        value: Chuỗi YYYY-MM-DD HH:mm:ss; giá trị rỗng hoặc sai định dạng được bỏ qua.

    Returns:
        Datetime gắn VN_TZ, hoặc None khi không đọc được.
    """
    if not value:
        return None
    try:
        return datetime.strptime(str(value), SEPAY_DATETIME_FORMAT).replace(tzinfo=VN_TZ)
    except ValueError:
        return None


def vn_date(moment: datetime) -> date:
    """Lấy ngày Việt Nam của một thời điểm có múi giờ.

    Args:
        moment: Datetime có múi giờ do caller cung cấp.

    Returns:
        Ngày sau khi chuyển thời điểm sang VN_TZ.
    """
    return moment.astimezone(VN_TZ).date()
