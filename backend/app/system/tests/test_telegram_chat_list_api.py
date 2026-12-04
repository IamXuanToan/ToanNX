"""Danh sách liên kết Hồ sơ dùng mine=true, không lẫn tài khoản khác dù là Admin."""

from typing import Any

import pytest

from app.system.models.telegram_chat import TelegramChat

pytestmark = pytest.mark.django_db


def test_superuser_profile_lists_only_own_links(superuser: Any, user: Any, login: Any) -> None:
    own = TelegramChat.objects.create(owner=superuser, chat_id="111", chat_type="private", status="active")
    other = TelegramChat.objects.create(owner=user, chat_id="222", chat_type="private", status="active")
    api = login(superuser)
    personal = api.get("/api/v1/system/telegram-chats?mine=true")
    assert personal.status_code == 200
    assert {item["id"] for item in personal.json()["data"]} == {str(own.pk)}
    all_links = api.get("/api/v1/system/telegram-chats")
    assert all_links.status_code == 200
    assert {str(own.pk), str(other.pk)} <= {item["id"] for item in all_links.json()["data"]}
