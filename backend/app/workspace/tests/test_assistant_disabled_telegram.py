"""Công tắc chatbot chung chặn cả webhook Telegram lẫn job đã xếp hàng trước lúc tắt."""

from typing import Any
from unittest.mock import Mock

import pytest

from app.system.models.telegram_chat import TelegramChat
from app.workspace.services.assistant_config_service import AssistantConfigService
from app.workspace.services.telegram_assistant_router_service import TelegramAssistantRouterService

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("queued", [False, True])
def test_global_switch_blocks_new_and_queued_telegram(user: Any, queued: bool) -> None:
    """Không gọi AI/tool khi Telegram riêng vẫn bật nhưng công tắc chatbot chung đã tắt.

    Args:
        user: Chủ chat Telegram đã đăng ký trong hệ thống.
        queued: True kiểm worker nhận job cũ có tin trạng thái cần dọn.
    """
    TelegramChat.objects.create(
        owner=user, chat_id="100023", chat_type="private", is_active=True, status=TelegramChat.Status.ACTIVE
    )
    AssistantConfigService().update_config(user, {"chatbot_enabled": False, "telegram_ai_enabled": True})
    router = TelegramAssistantRouterService()
    router.assistant_service.chat = Mock()
    router.reply_service.send_reply = Mock()
    update: dict[str, Any] = {
        "message": {"text": "/hom_nay", "from": {"id": 100023}, "chat": {"id": 100023, "type": "private"}}
    }
    if queued:
        update["_assistant_processing_message_id"] = 12
    result = router.process_async_update(update) if queued else router.handle_webhook_update(update)
    assert result["reason"] == "chatbot_globally_disabled"
    router.assistant_service.chat.assert_not_called()
    if queued:
        router.reply_service.send_reply.assert_called_once()
    else:
        router.reply_service.send_reply.assert_not_called()
