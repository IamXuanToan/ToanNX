"""Nơi nhận Telegram của từng người: mã 10 phút → link `startgroup`/`start` bot chung → Webhook/Kiểm tra."""

import secrets
from datetime import timedelta
from typing import Any
from uuid import uuid4

from django.db import transaction
from django.db.models import QuerySet
from django.utils import timezone

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.not_found_error import NotFoundError
from app.core.services.core_crud_service import CoreCrudService
from app.system.constants.notification_defaults import TELEGRAM_REGISTRATION_MINUTES
from app.system.constants.notification_error_code import NotificationErrorCode
from app.system.constants.system_notification_event import SystemNotificationEvent
from app.system.models.telegram_chat import TelegramChat
from app.system.permissions.telegram_chat_permission import TelegramChatPermission
from app.system.repositories.notification_delivery_repository import NotificationDeliveryRepository
from app.system.repositories.telegram_chat_repository import TelegramChatRepository
from app.system.services.notification_service import NotificationService
from app.system.services.telegram_bot_service import TelegramBotService
from app.system.services.telegram_chat_delivery_service import TelegramChatDeliveryService
from app.system.services.telegram_client import TelegramClient
from app.system.types.notification_payload import NotificationPayload
from app.system.types.telegram_delivery_target import TelegramDeliveryTarget
from app.system.types.telegram_send_result import TelegramSendResult

Status = TelegramChat.Status
SENDER_ROLES = ("administrator", "member", "creator")
CODE_LENGTH = 12
LINK_KINDS = {"group": "startgroup", "private": "start"}
LEFT_STATUSES = frozenset({"left", "kicked"})


class TelegramChatService(CoreCrudService[TelegramChat, TelegramChatRepository]):
    """Không nhận chat id nhập tay chưa xác minh; chỉ chủ (hoặc `manage_all`) thấy và thao tác chat."""

    repository_class = TelegramChatRepository
    owner_field = "owner"
    manage_all_permission = TelegramChatPermission.MANAGE_ALL.code

    def __init__(
        self,
        repository: TelegramChatRepository | None = None,
        client: TelegramClient | None = None,
        telegram_bot_service: TelegramBotService | None = None,
    ) -> None:
        """Khởi tạo phụ thuộc."""
        super().__init__(repository or TelegramChatRepository())
        self.notification_service = NotificationService()
        self.delivery_repository = NotificationDeliveryRepository()
        self.delivery_result_service = TelegramChatDeliveryService(self.repository)
        self.client = client or TelegramClient()
        self.telegram_bot_service = telegram_bot_service or TelegramBotService(client=self.client)

    def personal_queryset(self, actor: Any) -> QuerySet[TelegramChat]:
        """Hồ sơ chỉ liệt kê liên kết của chính người dùng, kể cả khi người dùng là Admin."""
        return self.repository.filter(owner_id=actor.pk)

    @transaction.atomic
    def start_registration(self, actor: Any, kind: str) -> dict[str, Any]:
        """Tạo bản chờ với mã; trả link thêm bot chung vào nhóm (`group`) hoặc chat riêng (`private`)."""
        bot = self.telegram_bot_service.bot_info()
        if not bot["configured"]:
            raise BusinessRuleError(
                "Chưa cấu hình bot Telegram hệ thống.", code=NotificationErrorCode.TELEGRAM_BOT_MISSING
            )
        username = bot["username"]
        if not username:
            me = self.client.get_me(self.telegram_bot_service.token())
            username = str(me.get("username") or "").lstrip("@").strip()
        if not username:
            raise BusinessRuleError(
                "Không xác định được username bot Telegram.", code=NotificationErrorCode.TELEGRAM_UNAVAILABLE
            )
        code = secrets.token_urlsafe(9).replace("-", "").replace("_", "")[:CODE_LENGTH]
        chat = self.repository.create(
            actor=actor,
            owner=actor,
            registration_kind=kind,
            registration_code=code,
            registration_expires_at=timezone.now() + timedelta(minutes=TELEGRAM_REGISTRATION_MINUTES),
        )
        parameter = LINK_KINDS.get(kind, LINK_KINDS["group"])
        return {"chat": chat, "code": code, "link": f"https://t.me/{username}?{parameter}={code}"}

    @transaction.atomic
    def verify(self, actor: Any, pk: Any) -> TelegramChat:
        """Tìm `/start <mã>` qua `getUpdates` khi dùng nút Kiểm tra thủ công (dev local), gửi tin xác nhận."""
        chat = self.get_for_write(actor, pk)
        if chat.status != Status.PENDING or not chat.registration_code:
            return self.check_group_permissions(chat, actor=actor) if chat.chat_type != "private" else chat
        if chat.registration_expires_at and chat.registration_expires_at < timezone.now():
            raise BusinessRuleError(
                "Mã đăng ký đã hết hạn, hãy tạo mã mới.",
                code=NotificationErrorCode.TELEGRAM_REGISTRATION_EXPIRED,
            )
        token = self.telegram_bot_service.token()
        found = self._find_registration(token, chat.registration_code)
        if found is None:
            raise BusinessRuleError(
                "Chưa thấy bot nhận mã này.", code=NotificationErrorCode.TELEGRAM_REGISTRATION_NOT_FOUND
            )
        if (found.get("type") == "private") != (chat.registration_kind == "private"):
            raise BusinessRuleError(
                "Mã liên kết không đúng loại chat.",
                code=NotificationErrorCode.TELEGRAM_REGISTRATION_NOT_FOUND,
            )
        updated = self._activate_chat(chat, found, actor=actor)
        self._enqueue_confirmation(updated)
        return updated

    @transaction.atomic
    def register_from_webhook_update(self, update: dict[str, Any]) -> TelegramChat | None:
        """Xử lý sự kiện `/start <code>` hoặc `my_chat_member` từ webhook Bot chung."""
        my_chat_member = update.get("my_chat_member")
        if isinstance(my_chat_member, dict):
            self._handle_membership_change(my_chat_member)

        message = update.get("message")
        if not isinstance(message, dict):
            return None
        code = self._extract_start_code(str(message.get("text") or ""))
        chat_obj = message.get("chat")
        if not code or not isinstance(chat_obj, dict) or chat_obj.get("id") is None:
            return None

        pending = self.repository.find_one(registration_code=code, status=Status.PENDING)
        if pending is None:
            return None
        if pending.registration_expires_at and pending.registration_expires_at < timezone.now():
            return None
        if (chat_obj.get("type") == "private") != (pending.registration_kind == "private"):
            return None
        if chat_obj.get("type") == "private":
            sender = message.get("from") or {}
            if sender.get("is_bot") or str(sender.get("id")) != str(chat_obj["id"]):
                return None

        updated = self._activate_chat(pending, chat_obj, actor=pending.owner)
        self._enqueue_confirmation(updated)
        return updated

    def send_test(self, actor: Any, pk: Any, idempotency_key: Any = None) -> dict[str, Any]:
        """Chỉ ghi outbox; response giữ nguyên trường chat và bổ sung trạng thái gửi."""
        chat = self.get_by_id_for(actor, pk)
        if not chat.chat_id or not chat.is_active or chat.status not in (Status.ACTIVE, Status.UNREACHABLE):
            raise BusinessRuleError("Chat chưa sẵn sàng.", code=NotificationErrorCode.TELEGRAM_CHAT_INACTIVE)
        self.telegram_bot_service.token()
        key = f"{chat.pk}:{idempotency_key or uuid4()}"
        self.notification_service.notify(
            SystemNotificationEvent.TELEGRAM_TEST_REQUESTED,
            dedup_key=key,
            recipient=chat.owner,
            telegram_target=TelegramDeliveryTarget(chat.pk, SystemNotificationEvent.TELEGRAM_TEST_REQUESTED),
            payload=NotificationPayload(
                title="Tin thử từ ToanNX", body="Kết nối Telegram đã sẵn sàng nhận thông báo."
            ),
        )
        delivery = self.delivery_repository.find_one(
            notification__event_code=SystemNotificationEvent.TELEGRAM_TEST_REQUESTED,
            notification__dedup_key=key,
            notification__recipient_id=chat.owner_id,
            target=str(chat.pk),
        )
        if delivery is None:
            raise BusinessRuleError(
                "Chưa ghi được hàng đợi gửi thử.", code=NotificationErrorCode.TELEGRAM_UNAVAILABLE
            )
        return {"chat": chat, "delivery_id": delivery.pk, "delivery_status": delivery.status}

    def test_status(self, actor: Any, pk: Any, delivery_id: Any) -> dict[str, Any]:
        """Không cho đoán delivery khác chat/người nhận/sự kiện."""
        chat = self.get_by_id_for(actor, pk)
        delivery = self.delivery_repository.find_one(
            pk=delivery_id,
            target=str(chat.pk),
            notification__recipient_id=chat.owner_id,
            notification__event_code=SystemNotificationEvent.TELEGRAM_TEST_REQUESTED,
        )
        if delivery is None:
            raise NotFoundError()
        return {
            "delivery_id": delivery.pk,
            "status": delivery.status,
            "last_error_code": delivery.last_error_code,
        }

    def _enqueue_confirmation(self, chat: TelegramChat) -> None:
        self.notification_service.notify(
            SystemNotificationEvent.TELEGRAM_LINKED,
            dedup_key=f"{chat.pk}:{chat.last_verified_at.isoformat() if chat.last_verified_at else ''}",
            recipient=chat.owner,
            telegram_target=TelegramDeliveryTarget(chat.pk, SystemNotificationEvent.TELEGRAM_LINKED),
            payload=NotificationPayload(
                title="Đã kết nối với ToanNX", body="Thông báo sẽ gửi vào nơi nhận này."
            ),
        )

    def verified_for(self, actor: Any) -> list[TelegramChat]:
        """Chat đã xác minh, đang bật của actor (dùng cho tùy chọn thông báo)."""
        return list(self.repository.filter(owner_id=actor.pk, status=Status.ACTIVE, is_active=True))

    def active_by_chat_id(self, chat_id: str) -> list[TelegramChat]:
        """Danh sách bản ghi TelegramChat đang hoạt động ứng với một `chat_id` Telegram."""
        return list(
            self.repository.filter(
                chat_id=chat_id, status=Status.ACTIVE, is_active=True, owner__is_active=True
            )
        )

    def apply_send_result(self, chat: TelegramChat, result: TelegramSendResult) -> TelegramChat:
        """Ủy quyền ghi kết quả cho dịch vụ dùng chung."""
        return self.delivery_result_service.apply_send_result(chat, result)

    def _activate_chat(self, pending: TelegramChat, chat_obj: dict[str, Any], *, actor: Any) -> TelegramChat:
        external_chat_id = str(chat_obj["id"])
        if chat_obj.get("type") == "private" and self.repository.has_identity_conflict(
            pending.owner_id, external_chat_id
        ):
            raise ConflictError("Tài khoản đã có liên kết Telegram. Hãy hủy liên kết cũ trong Hồ sơ trước.")
        existing = self.repository.find_one(owner_id=pending.owner_id, chat_id=external_chat_id)
        target = existing or pending
        updated = self.repository.update(
            target,
            actor=actor,
            chat_id=external_chat_id,
            title=chat_obj.get("title") or chat_obj.get("username") or chat_obj.get("first_name") or "",
            chat_type=chat_obj.get("type", ""),
            status=Status.ACTIVE,
            is_active=True,
            registration_code=None,
            registration_expires_at=None,
            last_verified_at=timezone.now(),
            last_error_code="",
        )
        if existing is not None and existing.pk != pending.pk:
            # Bản chờ đã gộp vào chat xác minh, không còn tài nguyên nghiệp vụ cần giữ.
            self.repository.hard_delete(pending)
        return (
            self.check_group_permissions(updated, actor=actor) if updated.chat_type != "private" else updated
        )

    def check_group_permissions(self, chat: TelegramChat, *, actor: Any) -> TelegramChat:
        """Kiểm quyền thực tế; không bắt bot làm admin chỉ để gửi hoặc sửa tin do chính bot gửi."""
        token = self.telegram_bot_service.token()
        me = self.client.get_me(token)
        member = self.client.get_chat_member(token, str(chat.chat_id), int(me["id"]))
        status = member.get("status")
        administrator = status in ("administrator", "creator")
        can_send = administrator
        if status == "restricted":
            can_send = bool(member.get("is_member") and member.get("can_send_messages"))
        elif status == "member":
            info = self.client.get_chat(token, str(chat.chat_id))
            can_send = bool((info.get("permissions") or {}).get("can_send_messages", True))
        can_read = status in ("administrator", "creator", "member", "restricted") and (
            administrator or bool(me.get("can_read_all_group_messages"))
        )
        return self.repository.update(
            chat,
            actor=actor,
            bot_can_send_messages=can_send,
            bot_can_read_all_messages=can_read,
            status=Status.ACTIVE if can_send else Status.UNREACHABLE,
            last_verified_at=timezone.now(),
            last_error_code="" if can_send else str(NotificationErrorCode.TELEGRAM_CHAT_INACTIVE),
        )

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> TelegramChat:
        """Chỉ bật nhận mọi tin khi bot thực sự có thể nhận/gửi trong nhóm."""
        if data.get("group_reply_mode") == TelegramChat.GroupReplyMode.ALL_MESSAGES:
            chat = self.check_group_permissions(self.get_for_write(actor, pk), actor=actor)
            if not chat.bot_can_read_all_messages or not chat.bot_can_send_messages:
                raise BusinessRuleError(
                    "Bot cần quyền gửi tin và tắt Privacy Mode (hoặc quyền quản trị) để nhận mọi tin nhóm.",
                    code=NotificationErrorCode.TELEGRAM_CHAT_INACTIVE,
                )
        return super().update(actor, pk, data)

    def _handle_membership_change(self, event: dict[str, Any]) -> None:
        chat_obj = event.get("chat") or {}
        if chat_obj.get("id") is None:
            return
        external_chat_id = str(chat_obj["id"])
        new_status = str((event.get("new_chat_member") or {}).get("status") or "")
        if new_status in LEFT_STATUSES:
            self.repository.update_where(
                {
                    "status": Status.REMOVED,
                    "last_error_code": "TELEGRAM_403",
                    "bot_can_send_messages": False,
                    "bot_can_read_all_messages": False,
                },
                chat_id=external_chat_id,
            )
        elif new_status in SENDER_ROLES:
            self.repository.update_where(
                {
                    "status": Status.ACTIVE,
                    "last_error_code": "",
                    "bot_can_send_messages": None,
                    "bot_can_read_all_messages": None,
                },
                chat_id=external_chat_id,
            )
        elif new_status == "restricted":
            member = event.get("new_chat_member") or {}
            can_send = bool(member.get("is_member") and member.get("can_send_messages"))
            self.repository.update_where(
                {
                    "status": Status.ACTIVE if can_send else Status.UNREACHABLE,
                    "bot_can_send_messages": can_send,
                    "bot_can_read_all_messages": None,
                },
                chat_id=external_chat_id,
            )

    def _resolve_bot_id(self, token: str) -> str:
        info = self.telegram_bot_service.bot_info()
        bot_id = str(info.get("bot_id") or "").strip()
        if bot_id:
            return bot_id
        me = self.client.get_me(token)
        return str(me.get("id") or "")

    def _find_registration(self, token: str, code: str) -> dict[str, Any] | None:
        for update in reversed(self.client.get_updates(token)):
            message = update.get("message") or {}
            extracted = self._extract_start_code(str(message.get("text") or ""))
            if extracted and extracted == code:
                chat = message.get("chat") or {}
                sender = message.get("from") or {}
                if chat.get("type") == "private" and (
                    sender.get("is_bot") or str(sender.get("id")) != str(chat.get("id"))
                ):
                    continue
                return chat or None
        return None

    @staticmethod
    def _extract_start_code(text: str) -> str:
        parts = text.strip().split()
        if len(parts) < 2:
            return ""
        cmd = parts[0]
        if cmd == "/start" or cmd.startswith("/start@"):
            return parts[1].strip()
        return ""
