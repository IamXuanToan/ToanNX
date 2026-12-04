"""Repository Hội thoại Trợ lý AI (1 luồng Web duy nhất cho mỗi user + kênh Telegram)."""

from typing import Any

from django.db.models import Count, Q, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.assistant_conversation import AssistantConversation


class AssistantConversationRepository(CoreRepository[AssistantConversation]):
    """Truy xuất phiên hội thoại; tách tải tin nhắn ra AssistantMessageRepository."""

    model = AssistantConversation

    def get_queryset(self) -> QuerySet[AssistantConversation]:
        """Chỉ select_related owner và annotate số lượng tin nhắn (không prefetch messages).

        Returns:
            QuerySet AssistantConversation theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết
                quả.
        """
        return (
            super()
            .get_queryset()
            .select_related("owner")
            .annotate(message_count=Count("messages", filter=Q(messages__deleted_at__isnull=True)))
        )

    def find_web_thread(self, owner_id: Any) -> AssistantConversation | None:
        """Tìm 1 luồng chat Web duy nhất của `owner_id`.

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.

        Returns:
            Bản ghi AssistantConversation phù hợp điều kiện tra cứu, hoặc None khi không tìm thấy.
        """
        return (
            self.get_queryset()
            .filter(owner_id=owner_id, channel=AssistantConversation.Channel.WEB)
            .order_by("-last_message_at", "-created_at")
            .first()
        )

    def find_for_channel(
        self, owner_id: Any, channel: str, external_chat_id: str = ""
    ) -> AssistantConversation | None:
        """Phiên hội thoại gần nhất ứng với kênh & `external_chat_id`.

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.
            channel: Kênh gửi thông báo đang được đối chiếu.
            external_chat_id: Định danh chat do Telegram cấp. Mặc định ''.

        Returns:
            Bản ghi AssistantConversation phù hợp điều kiện tra cứu, hoặc None khi không tìm thấy.
        """
        return (
            self.get_queryset()
            .filter(owner_id=owner_id, channel=channel, external_chat_id=external_chat_id)
            .order_by("-last_message_at", "-created_at")
            .first()
        )
