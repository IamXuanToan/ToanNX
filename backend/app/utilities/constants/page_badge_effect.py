"""Hiệu ứng nhãn được phép trong cấu hình trang và sản phẩm."""

from enum import StrEnum


class PageBadgeEffect(StrEnum):
    """Chỉ ánh xạ sang class CSS có sẵn, không chấp nhận CSS tùy ý."""

    NONE = "none"
    PULSE = "pulse"
    WIGGLE = "wiggle"
    COLOR_CYCLE = "color_cycle"
    BLINK = "blink"
    SHINE = "shine"
