"""Logging filter giới hạn mức log tối đa cho luồng stdout."""

import logging


class MaxLevelFilter(logging.Filter):
    """Chỉ giữ lại log có mức nhỏ hơn hoặc bằng `max_level` (mặc định `INFO`)."""

    def __init__(self, max_level: int = logging.INFO) -> None:
        """Khởi tạo ngưỡng mức log tối đa cho handler.

        Args:
            max_level: Mức cao nhất được giữ lại, mặc định logging.INFO.
        """
        super().__init__()
        self.max_level = max_level

    def filter(self, record: logging.LogRecord) -> bool:
        """Quyết định giữ bản ghi theo ngưỡng mức log đã cấu hình.

        Args:
            record: Bản ghi đang được handler xét.

        Returns:
            True khi levelno nhỏ hơn hoặc bằng max_level.
        """
        return record.levelno <= self.max_level
