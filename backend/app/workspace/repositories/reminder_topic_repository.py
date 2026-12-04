"""Repository Chủ đề nhắc việc."""

from typing import Any

from django.db.models import Case, QuerySet, Value, When

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.reminder_topic import ReminderTopic


class ReminderTopicRepository(CoreRepository[ReminderTopic]):
    """Truy xuất danh mục chủ đề dùng chung, loại bản đã xóa mềm qua repository gốc."""

    model = ReminderTopic

    def get_queryset(self) -> QuerySet[ReminderTopic]:
        """Nạp trước thông tin nguồn tạo và sắp xếp ổn định theo thứ tự/tên.

        Returns:
            QuerySet chủ đề còn sống cho danh sách và kiểm tham chiếu.
        """
        return super().get_queryset().select_related("owner").order_by("sort_order", "name")

    def list_for_actor(self, owner_id: Any) -> QuerySet[ReminderTopic]:
        """Lấy toàn bộ danh mục dùng chung cho caller đang xác thực.

        Args:
            owner_id: ID caller giữ để tương thích contract; không dùng làm bộ lọc chủ đề.

        Returns:
            QuerySet chủ đề còn sống, gồm mẫu seed và mục người khác tạo.
        """
        return self.get_queryset()

    def find_usable_for_actor(self, owner_id: Any, topic_id: Any) -> ReminderTopic | None:
        """Tìm UUID chủ đề dùng chung còn sống khi gắn vào Nhắc việc.

        Args:
            owner_id: ID caller, không giới hạn theo người tạo danh mục.
            topic_id: UUID chủ đề cần tìm.

        Returns:
            Chủ đề hoặc None khi đã xóa/không tồn tại.
        """
        return self.list_for_actor(owner_id).filter(pk=topic_id).first()

    def find_by_name_for_actor(self, owner_id: Any, name: str) -> ReminderTopic | None:
        """Ưu tiên tên chính xác trước khớp một phần, không phân biệt hoa thường, cho tool Trợ lý.

        Args:
            owner_id: ID caller, không giới hạn theo nguồn tạo danh mục.
            name: Tên/cụm từ cần tìm, bỏ khoảng trắng hai đầu.

        Returns:
            Chủ đề khớp hoặc None khi không có kết quả/tên rỗng.
        """
        cleaned = name.strip()
        if not cleaned:
            return None
        return (
            self.list_for_actor(owner_id)
            .filter(name__icontains=cleaned)
            .annotate(_exact_name=Case(When(name__iexact=cleaned, then=Value(0)), default=Value(1)))
            .order_by("_exact_name", "owner_id", "sort_order", "name", "pk")
            .first()
        )
