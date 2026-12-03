"""Repository Tin nhắn trong hội thoại Trợ lý AI."""

from datetime import datetime
from typing import Any

from django.db.models import Q, QuerySet, Sum, Value
from django.db.models.functions import Coalesce

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.assistant_message import AssistantMessage


class AssistantMessageRepository(CoreRepository[AssistantMessage]):
    """Truy xuất lịch sử tin nhắn và đo mức tiêu thụ token."""

    model = AssistantMessage

    def get_queryset(self) -> QuerySet[AssistantMessage]:
        """Nạp trước conversation cha.

        Returns:
            QuerySet AssistantMessage theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        return super().get_queryset().select_related("conversation")

    def list_recent(self, conversation_id: Any, *, limit: int = 50) -> tuple[list[AssistantMessage], bool]:
        """Trả danh sách tối đa `limit` tin mới nhất theo thứ tự cũ → mới kèm cờ `has_more`.

        Args:
            conversation_id: Khóa chính cuộc hội thoại cần đọc hoặc ghi trạng thái.
            limit: Số phần tử tối đa cần lấy hoặc xử lý. Mặc định 50.

        Returns:
            Tuple theo thứ tự (items, has_more).
        """
        qs = self.get_queryset().filter(conversation_id=conversation_id).order_by("-created_at", "-id")
        rows = list(qs[: limit + 1])
        has_more = len(rows) > limit
        items = list(reversed(rows[:limit]))
        return items, has_more

    def visible_queryset_for_conversation(self, conversation_id: Any) -> QuerySet[AssistantMessage]:
        """QuerySet tin nhắn hiển thị (ẩn hoàn toàn bước Tool nội bộ & bong bóng rỗng).

        Args:
            conversation_id: Khóa chính cuộc hội thoại cần đọc hoặc ghi trạng thái.

        Returns:
            QuerySet AssistantMessage với điều kiện content__regex, conversation_id, role__in; chưa đánh giá
                cho
            đến khi caller đọc kết quả.
        """
        return (
            self.get_queryset()
            .filter(
                conversation_id=conversation_id,
                role__in=[AssistantMessage.Role.USER, AssistantMessage.Role.ASSISTANT],
            )
            .filter(Q(tool_calls__isnull=True) | Q(tool_calls=[]))
            .exclude(content__regex=r"^\s*$")
            .order_by("-created_at", "-id")
        )

    def list_recent_chat_turns(self, conversation_id: Any, *, limit: int = 10) -> list[AssistantMessage]:
        """Lấy tối đa `limit` lượt hỏi-đáp sạch gần nhất cho LLM (bỏ TOOL, stub rỗng và lỗi fallback).

        Args:
            conversation_id: Khóa chính cuộc hội thoại cần đọc hoặc ghi trạng thái.
            limit: Số phần tử tối đa cần lấy hoặc xử lý. Mặc định 10.

        Returns:
            Tối đa limit tin nhắn ngữ cảnh hiển thị và không lỗi, đảo từ truy vấn mới nhất sang thứ tự hội
                thoại.
        """
        qs = self.visible_queryset_for_conversation(conversation_id).filter(is_error=False)
        return list(reversed(list(qs[:limit])))

    def queryset_for_conversation(self, conversation_id: Any) -> QuerySet[AssistantMessage]:
        """QuerySet toàn bộ bản ghi hội thoại (kể cả Tool) theo thứ tự mới → cũ.

        Args:
            conversation_id: Khóa chính cuộc hội thoại cần đọc hoặc ghi trạng thái.

        Returns:
            QuerySet AssistantMessage với điều kiện conversation_id; chưa đánh giá cho đến khi caller đọc kết
            quả.
        """
        return self.get_queryset().filter(conversation_id=conversation_id).order_by("-created_at", "-id")

    def sum_tokens_since(self, owner_id: Any, since_dt: datetime) -> int:
        """Tổng token đã tiêu thụ của `owner` từ thời điểm `since_dt`.

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.
            since_dt: Mốc thời gian bắt đầu cần thống kê token hoặc hoạt động.

        Returns:
            Tổng token được ghi nhận từ mốc thời gian đã yêu cầu.
        """
        agg = (
            super()
            .get_queryset()
            .filter(conversation__owner_id=owner_id, created_at__gte=since_dt)
            .aggregate(total=Coalesce(Sum("tokens_used"), Value(0)))
        )
        return int(agg["total"])
