"""Đích nội bộ cho hai sự kiện kết nối Telegram đã được kiểm quyền."""

from dataclasses import dataclass
from uuid import UUID

from app.system.constants.system_notification_event import SystemNotificationEvent


@dataclass(frozen=True)
class TelegramDeliveryTarget:
    """Không nhận trực tiếp từ dữ liệu request; purpose phải khớp sự kiện."""

    chat_id: UUID
    purpose: SystemNotificationEvent
