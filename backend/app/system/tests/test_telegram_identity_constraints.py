"""Một định danh Telegram riêng chỉ thuộc một tài khoản đang xác minh hợp lệ."""

from typing import Any

import pytest
from django.db import IntegrityError, transaction

from app.system.models.telegram_chat import TelegramChat
from app.system.tests.factories.user_factory import UserFactory

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("same_owner", [False, True])
def test_private_identity_is_unique(user: Any, same_owner: bool) -> None:
    TelegramChat.objects.create(owner=user, chat_id="111", chat_type="private", status="active")
    other_owner = user if same_owner else UserFactory()
    with pytest.raises(IntegrityError), transaction.atomic():
        TelegramChat.objects.create(
            owner=other_owner,
            chat_id="222" if same_owner else "111",
            chat_type="private",
            status="active",
        )
