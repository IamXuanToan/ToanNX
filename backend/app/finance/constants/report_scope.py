"""Phạm vi báo cáo độc lập với quyền quản trị của tài khoản."""

from enum import StrEnum


class ReportScope(StrEnum):
    """Portal luôn truyền PERSONAL; ADMIN chỉ dành cho quyền quản lý toàn bộ thu nhập."""

    PERSONAL = "PERSONAL"
    ADMIN = "ADMIN"
