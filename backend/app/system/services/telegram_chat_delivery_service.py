"""Ghi kết quả Telegram dùng chung cho outbox và nơi nhận."""

from django.utils import timezone

from app.system.models.telegram_chat import TelegramChat
from app.system.repositories.telegram_chat_repository import TelegramChatRepository
from app.system.types.telegram_send_result import TelegramSendResult

Status = TelegramChat.Status


class TelegramChatDeliveryService:
    """Không phụ thuộc bộ phát thông báo để tránh vòng khởi tạo."""

    def __init__(self, repository: TelegramChatRepository | None = None) -> None:
        """Khởi tạo repository."""
        self.repository = repository or TelegramChatRepository()

    def apply_send_result(self, chat: TelegramChat, result: TelegramSendResult) -> TelegramChat:
        """403 → bot bị xóa khỏi chat; nâng supergroup → đổi chat id; lỗi khác → không gửi được."""
        if result.ok:
            return self.repository.update(
                chat, status=Status.ACTIVE, last_error_code="", last_verified_at=timezone.now()
            )
        if result.migrate_to_chat_id:
            return self.repository.update(
                chat, chat_id=result.migrate_to_chat_id, last_error_code=result.error_code
            )
        status = Status.REMOVED if result.error_code == "TELEGRAM_403" else Status.UNREACHABLE
        return self.repository.update(chat, status=status, last_error_code=result.error_code)
