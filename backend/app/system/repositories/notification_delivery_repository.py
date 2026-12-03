"""Repository outbox thông báo."""

from typing import Any

from django.db.models import Min, Q, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.system.models.notification_delivery import NotificationDelivery

Status = NotificationDelivery.Status


class NotificationDeliveryRepository(CoreRepository[NotificationDelivery]):
    """Truy cập dữ liệu NotificationDelivery."""

    model = NotificationDelivery

    def get_queryset(self) -> QuerySet[NotificationDelivery]:
        """Tải sẵn thông báo và người nhận để dispatch không gây N+1 cho hai quan hệ.

        Returns:
            QuerySet các outbox còn sống với quan hệ notification/recipient.
        """
        return super().get_queryset().select_related("notification", "notification__recipient")

    def due_ids(self, now: Any, max_attempts: int, limit: int) -> list[Any]:
        """Lấy ID bản chờ đã đến hạn và chưa vượt số lần thử.

        Args:
            now: Mốc thời gian có timezone của lô gửi.
            max_attempts: Giới hạn số lần thử; loại bản đã đạt giới hạn.
            limit: Số ID tối đa của lô.

        Returns:
            Danh sách ID theo thứ tự tạo cũ trước.
        """
        return list(
            self.get_queryset()
            .filter(status=Status.PENDING, attempts__lt=max_attempts)
            .filter(Q(next_attempt_at__isnull=True) | Q(next_attempt_at__lte=now))
            .order_by("created_at")
            .values_list("pk", flat=True)[:limit]
        )

    def next_due_at(self, now: Any, max_attempts: int) -> Any | None:
        """Tìm mốc sớm nhất còn bản chờ trong giới hạn số lần thử.

        Args:
            now: Mốc dùng cho bản chưa có lịch thử lại.
            max_attempts: Loại bản đã đạt giới hạn số lần thử.

        Returns:
            Mốc sớm nhất hoặc None khi không còn bản cần gửi.
        """
        pending = self.get_queryset().filter(status=Status.PENDING, attempts__lt=max_attempts)
        if pending.filter(next_attempt_at__isnull=True).exists():
            return now
        return pending.aggregate(value=Min("next_attempt_at"))["value"]

    def lock_pending(self, pk: Any) -> NotificationDelivery | None:
        """Khóa bản PENDING trong transaction, bỏ qua dòng đang bị worker khác giữ.

        Args:
            pk: ID outbox cần khóa.

        Returns:
            Bản đã khóa hoặc None nếu đã xử lý/không còn/bị khóa bởi worker khác.
        """
        return (
            self.get_queryset()
            .select_for_update(skip_locked=True, of=("self",))
            .filter(pk=pk, status=Status.PENDING)
            .first()
        )
