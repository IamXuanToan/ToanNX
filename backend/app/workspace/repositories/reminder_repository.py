"""Repository Nhắc việc cá nhân."""

from datetime import date
from typing import Any

from django.db.models import QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.reminder import Reminder


class ReminderRepository(CoreRepository[Reminder]):
    """Truy xuất công việc và nhắc hẹn."""

    model = Reminder

    def get_queryset(self) -> QuerySet[Reminder]:
        """Nạp trước owner và chủ đề.

        Returns:
            QuerySet Reminder theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        return super().get_queryset().select_related("owner", "topic")

    def list_pending_between(
        self, owner_id: Any, *, start_date: date | None = None, end_date: date | None = None, limit: int = 15
    ) -> tuple[list[Reminder], int]:
        """Việc chưa hoàn thành trong khoảng ngày cho Dashboard/AI Tool.

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.
            start_date: Ngày đầu của khoảng cần xử lý. Mặc định None.
            end_date: Ngày cuối của khoảng cần xử lý. Mặc định None.
            limit: Số phần tử tối đa cần lấy hoặc xử lý. Mặc định 15.

        Returns:
            Tuple theo thứ tự (list(qs[:limit]), qs.count()).
        """
        qs = self.get_queryset().filter(owner_id=owner_id, is_completed=False)
        if start_date is not None:
            qs = qs.filter(due_date__gte=start_date)
        if end_date is not None:
            qs = qs.filter(due_date__lte=end_date)
        qs = qs.order_by("due_date", "due_time", "created_at")
        return list(qs[:limit]), qs.count()

    def list_between(self, owner_id: Any, start_date: date, end_date: date) -> list[Reminder]:
        """Mọi nhắc việc trong khoảng ngày (cho Calendar).

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.
            start_date: Ngày đầu của khoảng cần xử lý.
            end_date: Ngày cuối của khoảng cần xử lý.

        Returns:
            Các nhắc việc của owner_id có due_date trong khoảng đóng start_date đến end_date, theo ngày rồi
                giờ đến hạn.
        """
        return list(
            self.get_queryset()
            .filter(owner_id=owner_id, due_date__gte=start_date, due_date__lte=end_date)
            .order_by("due_date", "due_time")
        )

    def list_all_pending_up_to(self, end_date: date, *, start_date: date | None = None) -> list[Reminder]:
        """Mọi nhắc việc chưa xong trong khoảng `due_date <= end_date` (có cận dưới khi cron quét).

        Args:
            end_date: Ngày cuối của khoảng cần xử lý.
            start_date: Ngày đầu của khoảng cần xử lý. Mặc định None.

        Returns:
            Các nhắc việc chưa hoàn thành đến end_date, từ start_date nếu có, theo ngày rồi giờ đến hạn.
        """
        qs = self.get_queryset().filter(is_completed=False, due_date__lte=end_date)
        if start_date is not None:
            qs = qs.filter(due_date__gte=start_date)
        return list(qs.order_by("due_date", "due_time"))
