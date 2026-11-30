"""Hồi quy định danh người gửi, quyền và tin đang xử lý; không gọi Telegram/LLM thật."""

import json
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

from app.system.services.telegram_chat_service import TelegramChatService
from app.system.types.telegram_send_result import TelegramSendResult
from app.workspace.services.telegram_assistant_reply_service import TelegramAssistantReplyService
from app.workspace.services.telegram_assistant_router_service import TelegramAssistantRouterService


def _router():
    owner = SimpleNamespace(pk="owner", is_active=True, has_perm=Mock(return_value=True))
    sender = SimpleNamespace(pk="sender", is_active=True, has_perm=Mock(return_value=True))
    group = SimpleNamespace(
        owner=owner,
        owner_id=owner.pk,
        chat_id="-100",
        chat_type="supergroup",
        group_reply_mode="mention_only",
    )
    dm = SimpleNamespace(
        owner=sender, owner_id=sender.pk, chat_id="111", chat_type="private", group_reply_mode="mention_only"
    )
    chats = Mock()
    chats.active_by_chat_id.side_effect = lambda chat_id: (
        [group] if chat_id == "-100" else [dm] if chat_id == "111" else []
    )
    bot, cfg, queue, assistant, replies, slash, cards = (Mock() for _ in range(7))
    bot.bot_info.return_value = {"username": "helper"}
    cfg.get_config.return_value = {}
    queue.is_configured.return_value = False
    slash.parse_command.return_value = ("", "")
    replies.send_reply.return_value = TelegramSendResult(ok=True, message_id="900")
    assistant.chat.return_value = {"reply": "Kết quả", "message": SimpleNamespace(metadata={})}
    cards.link_lines.return_value = ""
    router = TelegramAssistantRouterService(
        telegram_chat_service=chats,
        telegram_bot_service=bot,
        config_service=cfg,
        qstash_client=queue,
        assistant_service=assistant,
        reply_service=replies,
        slash_service=slash,
        result_card_builder=cards,
    )
    update = {
        "update_id": 7,
        "message": {
            "message_id": 5,
            "chat": {"id": -100, "type": "supergroup"},
            "from": {"id": 111},
            "text": "@helper việc hôm nay",
        },
    }
    return router, update, sender


def test_group_uses_linked_sender_not_room_owner():
    router, update, sender = _router()
    result = router.handle_webhook_update(update)
    assert result["handled"] is True
    assert router.assistant_service.chat.call_args.args[0] is sender
    assert router.assistant_service.chat.call_args.kwargs["is_owner"] is True
    assert router.assistant_service.chat.call_args.kwargs["allow_personal_tools"] is True


def test_unlinked_sender_never_runs_as_room_owner():
    router, update, _ = _router()
    update["message"]["from"]["id"] = 222
    result = router.handle_webhook_update(update)
    assert result["reason"] == "telegram_account_not_linked"
    router.assistant_service.chat.assert_not_called()


def test_linked_sender_still_requires_assistant_permission():
    router, update, sender = _router()
    sender.has_perm.return_value = False
    assert router.handle_webhook_update(update)["reason"] == "assistant_permission_denied"
    router.assistant_service.chat.assert_not_called()


def test_processing_reply_is_sent_before_model_and_edited_afterwards():
    router, update, _ = _router()

    def answer(*args, **kwargs):
        assert router.reply_service.send_reply.call_count == 1
        assert router.reply_service.send_reply.call_args.kwargs["reply_to_message_id"] == 5
        return {"reply": "Kết quả", "message": SimpleNamespace(metadata={})}

    router.assistant_service.chat.side_effect = answer
    router.handle_webhook_update(update)
    assert router.reply_service.send_reply.call_args.kwargs["processing_message_id"] == 900


def test_queue_carries_processing_message_id_and_worker_does_not_send_another():
    router, update, _ = _router()
    router.qstash_client.is_configured.return_value = True
    router.qstash_client.publish.return_value = True
    assert router.handle_webhook_update(update)["queued"] is True
    forwarded = json.loads(router.qstash_client.publish.call_args.kwargs["body"])["update"]
    assert forwarded["_assistant_processing_message_id"] == 900
    router.reply_service.send_reply.reset_mock()
    router.process_async_update(forwarded)
    assert router.reply_service.send_reply.call_count == 1
    assert router.reply_service.send_reply.call_args.kwargs["processing_message_id"] == 900


def test_error_replaces_pending_message():
    router, update, _ = _router()
    router.assistant_service.chat.side_effect = RuntimeError("Lỗi giả lập")
    assert router.handle_webhook_update(update)["reason"] == "processing_failed"
    assert router.reply_service.send_reply.call_args.kwargs["processing_message_id"] == 900


def test_permission_revoked_while_queued_replaces_pending_without_model():
    router, update, sender = _router()
    sender.has_perm.return_value = False
    update["_assistant_processing_message_id"] = 900
    assert router.process_async_update(update)["reason"] == "assistant_permission_denied"
    assert router.reply_service.send_reply.call_args.kwargs["processing_message_id"] == 900
    router.assistant_service.chat.assert_not_called()


def test_webhook_cannot_choose_existing_message_to_edit():
    router, update, _ = _router()
    update["_assistant_processing_message_id"] = 123
    router.handle_webhook_update(update)
    assert "processing_message_id" not in router.reply_service.send_reply.call_args_list[0].kwargs
    assert router.reply_service.send_reply.call_args.kwargs["processing_message_id"] == 900


def test_personal_chat_list_never_inherits_admin_global_scope():
    repository = Mock()
    actor = SimpleNamespace(pk="admin", is_superuser=True)
    service = TelegramChatService(repository=repository)
    assert service.personal_queryset(actor) is repository.filter.return_value
    repository.filter.assert_called_once_with(owner_id="admin")


def test_group_policy_changed_while_queued_closes_processing_message():
    router, update, _ = _router()
    update["_assistant_processing_message_id"] = 900
    update["message"]["text"] = "việc hôm nay"
    assert router.process_async_update(update)["reason"] == "mention_required"
    router.assistant_service.chat.assert_not_called()
    assert router.reply_service.send_reply.call_args.kwargs["processing_message_id"] == 900


def test_group_callback_cannot_be_used_by_someone_else():
    router, _, _ = _router()
    message, _ = router._message_from_callback(
        {
            "id": "c",
            "data": "aqr:111:1",
            "from": {"id": 222},
            "message": {
                "chat": {"type": "supergroup"},
                "reply_markup": {"inline_keyboard": [[{"text": "Xóa", "callback_data": "aqr:111:1"}]]},
            },
        }
    )
    assert message is None
    router.reply_service.reject_choice.assert_called_once()


def test_reply_edits_existing_message_instead_of_sending_duplicate():
    bot, client = Mock(), Mock()
    bot.is_configured.return_value = True
    client.edit_message.return_value = True
    result = TelegramAssistantReplyService(bot, client).send_reply(
        "-100", "**Kết quả**", processing_message_id=900
    )
    assert result.ok
    client.edit_message.assert_called_once()
    client.send_message.assert_not_called()


@pytest.mark.parametrize(
    "status,permissions,privacy_disabled,send,read",
    [
        ("administrator", {}, False, True, True),
        ("member", {"can_send_messages": False}, False, False, False),
        ("member", {"can_send_messages": True}, True, True, True),
        ("restricted", {"is_member": True, "can_send_messages": True}, False, True, False),
        ("kicked", {}, True, False, False),
    ],
)
def test_bot_permissions_follow_actual_telegram_rights(status, permissions, privacy_disabled, send, read):
    repository, client, bot = Mock(), Mock(), Mock()
    client.get_me.return_value = {"id": 99, "can_read_all_group_messages": privacy_disabled}
    client.get_chat_member.return_value = {"status": status, **permissions}
    client.get_chat.return_value = {"permissions": permissions}
    chat = SimpleNamespace(chat_id="-100")
    TelegramChatService(
        repository=repository, client=client, telegram_bot_service=bot
    ).check_group_permissions(chat, actor=Mock())
    assert repository.update.call_args.kwargs["bot_can_send_messages"] is send
    assert repository.update.call_args.kwargs["bot_can_read_all_messages"] is read
