"""Trạng thái gửi thử chỉ đọc được trong đúng chat và chủ sở hữu."""

from typing import Any
from uuid import uuid4

import pytest

from app.system.models.notification import Notification
from app.system.models.notification_delivery import NotificationDelivery
from app.system.models.telegram_chat import TelegramChat
from app.system.permissions.telegram_chat_permission import TelegramChatPermission as P
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db


def test_status_scoped_to_chat(user: Any, superuser: Any, login: Any, client: Any) -> None:
    grant(user, P.CREATE)
    chat = TelegramChat.objects.create(owner=user, chat_id="123", status="active")
    notification = Notification.objects.create(
        recipient=user,
        event_code="system.telegram_chat.test_requested",
        dedup_key="a",
        title="Thử",
        scope="PERSONAL",
        level="INFO",
        module="system",
    )
    delivery = NotificationDelivery.objects.create(
        notification=notification, target=str(chat.pk), channel="TELEGRAM"
    )
    url = f"/api/v1/system/telegram-chats/{chat.pk}/test-status"
    assert client.get(url).status_code == 401
    api = login(user)
    assert api.get(url).status_code == 400
    response = api.get(url, {"delivery_id": str(delivery.pk)})
    assert response.status_code == 200 and response.json()["data"]["status"] == "PENDING"
    assert api.get(url, {"delivery_id": str(uuid4())}).status_code == 404
    delivery.target = str(uuid4())
    delivery.save(update_fields=["target"])
    assert api.get(url, {"delivery_id": str(delivery.pk)}).status_code == 404
    foreign = TelegramChat.objects.create(owner=superuser, chat_id="456", status="active")
    assert (
        api.get(
            f"/api/v1/system/telegram-chats/{foreign.pk}/test-status", {"delivery_id": str(delivery.pk)}
        ).status_code
        == 404
    )
