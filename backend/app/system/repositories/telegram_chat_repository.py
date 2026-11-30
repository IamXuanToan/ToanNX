"""Repository nơi nhận Telegram."""

from typing import Any

from django.db.models import Q, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.system.models.telegram_chat import TelegramChat


class TelegramChatRepository(CoreRepository[TelegramChat]):
    """Truy cập dữ liệu TelegramChat."""

    model = TelegramChat

    def get_queryset(self) -> QuerySet[TelegramChat]:
        """Nạp người dùng cùng nơi nhận để định tuyến không phát sinh truy vấn theo từng bản ghi."""
        return super().get_queryset().select_related("owner")

    def has_identity_conflict(self, owner_id: Any, chat_id: str) -> bool:
        """Mỗi Telegram cá nhân chỉ gắn một tài khoản hệ thống và ngược lại."""
        return (
            self.get_queryset()
            .filter(chat_type="private", status=TelegramChat.Status.ACTIVE)
            .filter(
                (Q(chat_id=chat_id) & ~Q(owner_id=owner_id)) | (Q(owner_id=owner_id) & ~Q(chat_id=chat_id))
            )
            .exists()
        )
