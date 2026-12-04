"""Gửi một bản outbox qua kênh của nó (PUSH/EMAIL/TELEGRAM); khóa dòng `skip_locked` để cron và request không
gửi trùng. Không phụ thuộc `NotificationService` (tránh vòng lặp): cảnh báo gửi lỗi do service gọi xử lý."""

import logging
import time
from datetime import datetime, timedelta
from typing import Any

from django.db import transaction
from django.utils import timezone

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.core.registry.module_registry import ModuleRegistry, module_registry
from app.system.constants.notification_channel import NotificationChannel
from app.system.constants.notification_defaults import (
    NOTIFICATION_MAX_ATTEMPTS,
    NOTIFICATION_RETRY_BACKOFF_MINUTES,
)
from app.system.constants.notification_error_code import NotificationErrorCode
from app.system.constants.system_notification_event import SystemNotificationEvent
from app.system.models.notification import Notification
from app.system.models.notification_delivery import NotificationDelivery
from app.system.models.telegram_chat import TelegramChat
from app.system.repositories.notification_delivery_repository import NotificationDeliveryRepository
from app.system.repositories.push_device_repository import PushDeviceRepository
from app.system.repositories.telegram_chat_repository import TelegramChatRepository
from app.system.services.email_service import EmailService
from app.system.services.fcm_client import FcmClient
from app.system.services.notification_message_formatter import NotificationMessageFormatter
from app.system.services.push_device_service import PushDeviceService
from app.system.services.telegram_bot_service import TelegramBotService
from app.system.services.telegram_chat_delivery_service import TelegramChatDeliveryService
from app.system.services.telegram_client import TelegramClient
from app.system.utils.frontend_url import get_frontend_origin

logger = logging.getLogger(__name__)
Status = NotificationDelivery.Status
Channel = NotificationChannel
# Kết quả một lần gửi: (trạng thái mới, mã lỗi, id phía nhà cung cấp, lỗi vĩnh viễn?)
Outcome = tuple[str, str, str, bool]
TEMPORARY_TELEGRAM_ERRORS = ("TELEGRAM_429", NotificationErrorCode.TELEGRAM_UNAVAILABLE.value)


class NotificationDispatcher:
    """Gửi từng outbox qua client có timeout provider; lỗi tạm lùi dần 1/5/15/60/240 phút.

    Timeout thuộc request provider, không cam kết tổng thời gian gồm OAuth/retry của SDK.
    """

    def __init__(
        self,
        repository: NotificationDeliveryRepository | None = None,
        push_device_repository: PushDeviceRepository | None = None,
        telegram_chat_repository: TelegramChatRepository | None = None,
        fcm_client: FcmClient | None = None,
        telegram_client: TelegramClient | None = None,
        email_service: EmailService | None = None,
        registry: ModuleRegistry | None = None,
    ) -> None:
        """Khởi tạo phụ thuộc của dispatcher, không thực hiện gửi khi dựng instance.

        Args:
            repository: Repository outbox và khóa bản gửi.
            push_device_repository: Repository thiết bị nhận push.
            telegram_chat_repository: Repository nơi nhận Telegram.
            fcm_client: Client FCM có timeout và kết quả phân loại lỗi.
            telegram_client: Client Bot Telegram chung.
            email_service: Service gửi email trong lượt dispatch riêng.
            registry: Danh mục sự kiện để kiểm lại quyền và định dạng nội dung.
        """
        self.repository = repository or NotificationDeliveryRepository()
        self.push_device_repository = push_device_repository or PushDeviceRepository()
        self.telegram_chat_repository = telegram_chat_repository or TelegramChatRepository()
        self.fcm_client = fcm_client or FcmClient()
        self.telegram_client = telegram_client or TelegramClient()
        self.email_service = email_service or EmailService()
        self.registry = registry or module_registry
        self.push_device_service = PushDeviceService(self.push_device_repository, self.fcm_client)
        self.telegram_bot_service = TelegramBotService(client=self.telegram_client)
        self.message_formatter = NotificationMessageFormatter(self.registry)
        self.telegram_chat_service = TelegramChatDeliveryService(self.telegram_chat_repository)

    def send(self, pk: Any) -> NotificationDelivery | None:
        """Gửi một bản còn PENDING (đang bị tiến trình khác giữ thì bỏ qua).

        Args:
            pk: ID bản outbox cần khóa; không phải ID thông báo trong chuông.

        Returns:
            Bản sau khi cập nhật; None nếu không còn gì để gửi.
        """
        with transaction.atomic():
            delivery = self.repository.lock_pending(pk)
            if delivery is None:
                return None
            started = time.perf_counter()
            status, error_code, message_id, permanent = self._attempt(delivery)
            # Chỉ id, kênh, trạng thái, mã lỗi, thời gian: không log email, chat id, token.
            logger.info(
                "notification.send delivery=%s channel=%s status=%s error=%s elapsed=%.0fms",
                delivery.pk,
                delivery.channel,
                status,
                error_code or "-",
                (time.perf_counter() - started) * 1000,
            )
            return self._record(delivery, status, error_code, message_id, permanent)

    def due_ids(self, limit: int) -> list[Any]:
        """Lấy một lô ID đến hạn và chưa hết lượt thử.

        Args:
            limit: Số bản tối đa cho lô dispatch.

        Returns:
            ID theo thứ tự tạo, không tải nội dung thông báo.
        """
        return self.repository.due_ids(timezone.now(), NOTIFICATION_MAX_ATTEMPTS, limit)

    def next_due_at(self) -> datetime | None:
        """Tìm mốc sớm nhất còn bản cần gửi để cập nhật lịch đánh thức.

        Returns:
            Thời điểm sớm nhất, hoặc None khi không còn bản pending được thử.
        """
        value: datetime | None = self.repository.next_due_at(timezone.now(), NOTIFICATION_MAX_ATTEMPTS)
        return value

    def _attempt(self, delivery: NotificationDelivery) -> Outcome:
        """Kiểm lại người nhận/quyền rồi gửi đúng kênh; nhận lỗi ngoài thành kết quả retry.

        Args:
            delivery: Bản outbox đang được khóa trong transaction.

        Returns:
            Trạng thái, mã lỗi, message ID và cờ lỗi vĩnh viễn của lần gửi.
        """
        notification = delivery.notification
        skip = self._skip_reason(notification)
        if skip:
            return Status.SKIPPED, skip, "", True
        try:
            if delivery.channel == Channel.PUSH:
                return self._push(delivery, notification)
            if delivery.channel == Channel.EMAIL:
                return self._email(delivery, notification)
            return self._telegram(delivery, notification)
        except Exception:  # noqa: BLE001 - lỗi nhà cung cấp ghi vào outbox để thử lại, không làm hỏng cron
            logger.exception("Gửi thông báo %s lỗi", delivery.pk)
            return Status.PENDING, NotificationErrorCode.SEND_FAILED, "", False

    def _skip_reason(self, notification: Notification) -> str:
        """Kiểm người nhận bị khóa hoặc đã mất quyền kể từ khi tạo thông báo.

        Args:
            notification: Thông báo đã nạp quan hệ người nhận.

        Returns:
            Mã lý do bỏ qua, hoặc chuỗi rỗng khi còn được gửi.
        """
        user = notification.recipient
        if not user.is_active:
            return NotificationErrorCode.RECIPIENT_INACTIVE
        event = self.registry.find_notification_event(notification.event_code)
        if event is not None and event.permission and not user.has_perm(event.permission):
            return NotificationErrorCode.PERMISSION_REVOKED
        return ""

    def _push(self, delivery: NotificationDelivery, notification: Notification) -> Outcome:
        """Gửi push nếu thiết bị hiện vẫn thuộc người nhận; chỉ tắt token xác nhận hỏng.

        Args:
            delivery: Outbox có target là ID thiết bị được chốt lúc tạo.
            notification: Nội dung và chủ thông báo.

        Returns:
            Kết quả gửi/bỏ qua; lỗi payload/cấu hình không làm tắt thiết bị.
        """
        device = self.push_device_repository.find_by_id(delivery.target)
        if device is None or not device.is_active or device.user_id != notification.recipient_id:
            return Status.SKIPPED, NotificationErrorCode.PUSH_TOKEN_INVALID, "", True
        result = self.fcm_client.send(
            device.fcm_token,
            {
                "notification_id": str(notification.pk),
                "scope": notification.scope,
                "level": notification.level,
                "title": notification.title,
                "body": notification.body[:500],
                "link": notification.link,
            },
        )
        if result.ok:
            return Status.SENT, "", result.message_id, False
        if result.permanent and result.error_code == NotificationErrorCode.PUSH_TOKEN_INVALID:
            self.push_device_service.deactivate(device.pk)
        return (
            (Status.FAILED if result.permanent else Status.PENDING),
            result.error_code,
            "",
            result.permanent,
        )

    def _email(self, delivery: NotificationDelivery, notification: Notification) -> Outcome:
        """Định dạng và gửi email trong worker, không ở request phát sự kiện.

        Args:
            delivery: Outbox chứa địa chỉ email đích.
            notification: Nội dung và link nội bộ cần chuyển sang link tuyệt đối.

        Returns:
            SENT khi service gửi thành công, PENDING với mã lỗi khi chưa gửi được.
        """
        text = self.message_formatter.plain_text(notification, self._absolute(notification.link))
        ok = self.email_service.send_now(
            subject=notification.title, recipient=delivery.target, text_body=text
        )
        if ok:
            return Status.SENT, "", "", False
        return Status.PENDING, NotificationErrorCode.EMAIL_FAILED, "", False

    def _telegram(self, delivery: NotificationDelivery, notification: Notification) -> Outcome:
        """Kiểm chủ/trạng thái chat và gửi bằng bot ENV chung.

        Args:
            delivery: Outbox có target là ID nơi nhận Telegram.
            notification: Nội dung, người nhận và mã sự kiện để xét nhánh kiểm tra chat.

        Returns:
            Kết quả gửi hoặc lý do bỏ qua; cập nhật trạng thái chat từ phản hồi provider.
        """
        chat = self.telegram_chat_repository.find_by_id(delivery.target)
        if chat is None or chat.owner_id != notification.recipient_id:
            return Status.SKIPPED, NotificationErrorCode.TELEGRAM_BOT_MISSING, "", True
        if not self.telegram_bot_service.is_configured():
            return Status.SKIPPED, NotificationErrorCode.TELEGRAM_BOT_MISSING, "", True
        special = notification.event_code in (
            SystemNotificationEvent.TELEGRAM_LINKED,
            SystemNotificationEvent.TELEGRAM_TEST_REQUESTED,
        )
        allowed_statuses = (
            (TelegramChat.Status.ACTIVE, TelegramChat.Status.UNREACHABLE)
            if special
            else (TelegramChat.Status.ACTIVE,)
        )
        if not chat.chat_id or not chat.is_active or chat.status not in allowed_statuses:
            return Status.SKIPPED, NotificationErrorCode.TELEGRAM_CHAT_INACTIVE, "", True
        try:
            token = self.telegram_bot_service.token()
        except BusinessRuleError:
            return Status.SKIPPED, NotificationErrorCode.TELEGRAM_BOT_MISSING, "", True
        result = self.telegram_client.send_message(token, chat.chat_id, self._telegram_html(notification))
        if result.ok:
            self.telegram_chat_service.apply_send_result(chat, result)
            return Status.SENT, "", result.message_id, False
        if result.error_code == NotificationErrorCode.TELEGRAM_BOT_TOKEN_INVALID:
            logger.warning("Token Bot Telegram chung bị từ chối khi gửi delivery=%s", delivery.pk)
            return Status.FAILED, result.error_code, "", True
        self.telegram_chat_service.apply_send_result(chat, result)
        temporary = result.error_code in TEMPORARY_TELEGRAM_ERRORS or bool(result.migrate_to_chat_id)
        return (Status.PENDING if temporary else Status.FAILED), result.error_code, "", not temporary

    def _telegram_html(self, notification: Notification) -> str:
        """Dựng HTML Telegram qua formatter dùng chung.

        Args:
            notification: Thông báo cần định dạng, gồm details và link nội bộ.

        Returns:
            Nội dung HTML đã escape bởi formatter và có link tuyệt đối.
        """
        return self.message_formatter.telegram_html(notification, self._absolute(notification.link))

    def _absolute(self, path: str) -> str:
        """Ghép link nội bộ với origin FE từ cấu hình vì worker không có request.

        Args:
            path: Đường dẫn frontend nội bộ hoặc chuỗi rỗng khi không có link.

        Returns:
            URL tuyệt đối hoặc chuỗi rỗng nếu thông báo không khai link.
        """
        if not path:
            return ""
        return f"{get_frontend_origin(None)}{path}"

    def _record(
        self, delivery: NotificationDelivery, status: str, error_code: str, message_id: str, permanent: bool
    ) -> NotificationDelivery:
        """Ghi kết quả và lịch retry theo số lượt, giữ đúng mã lỗi cuối.

        Args:
            delivery: Bản outbox đang khóa với số lần thử cũ.
            status: Trạng thái thu được từ lần gửi.
            error_code: Mã lỗi đã chuẩn hóa, không chứa nội dung bí mật provider.
            message_id: ID tin nhắn provider trả về khi thành công.
            permanent: Lỗi không nên thử lại cho bản gửi này.

        Returns:
            Outbox đã cập nhật trạng thái, số lần thử và mốc gửi/thử lại tương ứng.
        """
        attempts = delivery.attempts + 1
        if status == Status.SENT:
            return self.repository.update(
                delivery,
                status=status,
                attempts=attempts,
                sent_at=timezone.now(),
                last_error_code="",
                provider_message_id=message_id,
            )
        if status == Status.PENDING and not permanent and attempts < NOTIFICATION_MAX_ATTEMPTS:
            backoff = NOTIFICATION_RETRY_BACKOFF_MINUTES[
                min(attempts, len(NOTIFICATION_RETRY_BACKOFF_MINUTES)) - 1
            ]
            return self.repository.update(
                delivery,
                status=Status.PENDING,
                attempts=attempts,
                last_error_code=error_code,
                next_attempt_at=timezone.now() + timedelta(minutes=backoff),
            )
        final = Status.SKIPPED if status == Status.SKIPPED else Status.FAILED
        return self.repository.update(delivery, status=final, attempts=attempts, last_error_code=error_code)
