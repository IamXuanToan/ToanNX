"""Repository nơi nhận Telegram."""

from typing import Any

from django.db.models import Q, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.system.models.telegram_chat import TelegramChat


class TelegramChatRepository(CoreRepository[TelegramChat]):
    """Truy cập dữ liệu TelegramChat."""

    model = TelegramChat

    def get_queryset(self) -> QuerySet[TelegramChat]:
        """Nạp người dùng cùng nơi nhận để định tuyến không phát sinh truy vấn theo từng bản ghi.

        Returns:
            QuerySet TelegramChat theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        return super().get_queryset().select_related("owner")

    def has_identity_conflict(self, owner_id: Any, chat_id: str) -> bool:
        """Mỗi Telegram cá nhân chỉ gắn một tài khoản hệ thống và ngược lại.

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.

        Returns:
            True khi định danh chat đã thuộc một liên kết khác trong phạm vi kiểm tra.
        """
        return (
            self.get_queryset()
            .filter(chat_type="private", status=TelegramChat.Status.ACTIVE)
            .filter(
                (Q(chat_id=chat_id) & ~Q(owner_id=owner_id)) | (Q(owner_id=owner_id) & ~Q(chat_id=chat_id))
            )
            .exists()
        )
