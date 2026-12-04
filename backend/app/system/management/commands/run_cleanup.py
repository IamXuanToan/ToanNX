"""`uv run python manage.py run_cleanup`: chạy mọi task dọn dữ liệu của các module."""

from typing import Any

from django.core.management.base import BaseCommand

from app.system.services.cleanup_service import CleanupService


class Command(BaseCommand):
    """Dọn dữ liệu hết hạn (rate limit, phiên, journal…)."""

    help = "Chạy mọi task dọn dữ liệu khai trong ModuleDescriptor.cleanup_tasks."

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            *args: Tham số vị trí chuyển tiếp cho hàm được bọc hoặc lệnh quản lý.
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(*args, **kwargs)
        self.cleanup_service = CleanupService()

    def handle(self, *args: Any, **options: Any) -> None:
        """Chạy và in kết quả.

        Args:
            *args: Tham số vị trí chuyển tiếp cho hàm được bọc hoặc lệnh quản lý.
            **options: Tùy chọn theo tên đã được parser lệnh hoặc caller phân giải.
        """
        for path, count in self.cleanup_service.run_all().items():
            self.stdout.write(f"{path}: {count}")
