"""Gửi thử qua outbox vào đúng chat, không phụ thuộc tùy chọn kênh."""

from typing import Any
from unittest.mock import patch
from uuid import uuid4

import pytest

from app.system.models.notification_delivery import NotificationDelivery
from app.system.models.notification_preference import NotificationPreference
from app.system.models.telegram_chat import TelegramChat
from app.system.permissions.telegram_chat_permission import TelegramChatPermission as P
from app.system.services.notification_dispatcher import NotificationDispatcher
from app.system.tests.helpers.permission_helper import grant
from app.system.types.telegram_send_result import TelegramSendResult

pytestmark = pytest.mark.django_db


def test_exact_chat_no_request_send_and_idempotency(user: Any, login: Any, settings: Any) -> None:
    settings.TELEGRAM_BOT_TOKEN = "test-token"
    grant(user, P.CREATE)
    chat = TelegramChat.objects.create(owner=user, chat_id="123", status="active")
    TelegramChat.objects.create(owner=user, chat_id="456", status="active")
    NotificationPreference.objects.create(
        user=user, event_code="system.telegram_chat.test_requested", channel="TELEGRAM", is_enabled=False
    )
    api, key = login(user), str(uuid4())
    with patch("app.system.services.telegram_client.TelegramClient.send_message") as send:
        first = api.post(
            f"/api/v1/system/telegram-chats/{chat.pk}/test", {"idempotency_key": key}, format="json"
        )
        second = api.post(
            f"/api/v1/system/telegram-chats/{chat.pk}/test", {"idempotency_key": key}, format="json"
        )
    assert first.status_code == second.status_code == 200, first.content
    send.assert_not_called()
    assert first.json()["data"]["delivery_id"] == second.json()["data"]["delivery_id"]
    assert first.json()["data"]["delivery_status"] == "PENDING"
    delivery = NotificationDelivery.objects.get()
    assert delivery.channel == "TELEGRAM" and delivery.target == str(chat.pk)
    with patch(
        "app.system.services.telegram_client.TelegramClient.send_message",
        return_value=TelegramSendResult(ok=True, message_id="1"),
    ) as send:
        NotificationDispatcher().send(delivery.pk)
        NotificationDispatcher().send(delivery.pk)
    assert send.call_count == 1
    delivery.refresh_from_db()
    assert delivery.status == "SENT"


@pytest.mark.parametrize("status,active", [("pending", True), ("removed", True), ("active", False)])
def test_inactive_rejected(user: Any, login: Any, status: str, active: bool) -> None:
    grant(user, P.UPDATE)
    chat = TelegramChat.objects.create(owner=user, chat_id="123", status=status, is_active=active)
    assert (
        login(user).post(f"/api/v1/system/telegram-chats/{chat.pk}/test", {}, format="json").status_code
        == 422
    )
    assert not NotificationDelivery.objects.exists()


def test_auth_and_owner(client: Any, user: Any, superuser: Any, login: Any) -> None:
    chat = TelegramChat.objects.create(owner=superuser, chat_id="123", status="active")
    url = f"/api/v1/system/telegram-chats/{chat.pk}/test"
    assert client.post(url, {}, format="json").status_code == 401
    api = login(user)
    assert api.post(url, {}, format="json").status_code == 403
    grant(user, P.UPDATE)
    assert api.post(url, {}, format="json").status_code == 404
    assert api.post(url, {"idempotency_key": "bad"}, format="json").status_code == 400


def test_unreachable_and_removed_before_dispatch(user: Any, login: Any, settings: Any) -> None:
    settings.TELEGRAM_BOT_TOKEN = "test-token"
    grant(user, P.UPDATE)
    chat = TelegramChat.objects.create(owner=user, chat_id="123", status="unreachable")
    response = login(user).post(f"/api/v1/system/telegram-chats/{chat.pk}/test", {}, format="json")
    assert response.status_code == 200, response.content
    chat.status = "removed"
    chat.save(update_fields=["status"])
    delivery = NotificationDelivery.objects.get()
    with patch("app.system.services.telegram_client.TelegramClient.send_message") as send:
        NotificationDispatcher().send(delivery.pk)
    send.assert_not_called()
    delivery.refresh_from_db()
    assert delivery.status == "SKIPPED"
