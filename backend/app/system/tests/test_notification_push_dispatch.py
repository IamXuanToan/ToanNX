"""Kiểm chủ thiết bị tại dispatch và chỉ tắt token khi có bằng chứng token hỏng."""

from typing import Any
from unittest.mock import patch

import pytest

from app.system.constants.notification_error_code import NotificationErrorCode
from app.system.models.notification_delivery import NotificationDelivery
from app.system.models.push_device import PushDevice
from app.system.services.notification_service import NotificationService
from app.system.tests.factories.user_factory import UserFactory
from app.system.types.notification_payload import NotificationPayload
from app.system.types.push_send_result import PushSendResult

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def _firebase(settings: Any) -> None:
    """Bật kênh giả để tạo outbox; mọi lượt gửi được mock trong test.

    Args:
        settings: Cấu hình Django riêng của test, không gọi Firebase thật.
    """
    settings.FIREBASE_PROJECT_ID = "qa"
    settings.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 = "e30="


def test_device_transferred_after_enqueue_does_not_receive_old_owner_notification(user: Any) -> None:
    """Thiết bị đổi sang B trước dispatch không nhận thông báo đang chờ của A.

    Args:
        user: Chủ A của thông báo và thiết bị lúc tạo outbox.
    """
    device = PushDevice.objects.create(user=user, fcm_token="qa-token")
    service = NotificationService()
    service.notify(
        "system.announcement.published",
        recipient=user,
        dedup_key="qa-owner",
        payload=NotificationPayload(title="Private A"),
        kick=False,
    )
    device.user = UserFactory()
    device.save(update_fields=["user"])
    with patch("app.system.services.fcm_client.FcmClient.send") as send:
        service.dispatch_pending(force=True)
    send.assert_not_called()
    delivery = NotificationDelivery.objects.get()
    assert delivery.status == NotificationDelivery.Status.SKIPPED
    assert delivery.last_error_code == NotificationErrorCode.PUSH_TOKEN_INVALID
    device.refresh_from_db()
    assert device.is_active


@pytest.mark.parametrize("code", ["FCM_400", "FCM_403", NotificationErrorCode.PUSH_NOT_CONFIGURED])
def test_permanent_payload_or_configuration_error_keeps_device_active(user: Any, code: str) -> None:
    """Lỗi payload/cấu hình làm lần gửi thất bại nhưng không vô hiệu hóa thiết bị hợp lệ.

    Args:
        user: Chủ thiết bị và thông báo.
        code: Lỗi vĩnh viễn của lần gửi, không phải token không hợp lệ.
    """
    device = PushDevice.objects.create(user=user, fcm_token="qa-token")
    service = NotificationService()
    service.notify(
        "system.announcement.published",
        recipient=user,
        dedup_key="qa-config",
        payload=NotificationPayload(title="QA"),
        kick=False,
    )
    with patch(
        "app.system.services.fcm_client.FcmClient.send",
        return_value=PushSendResult(ok=False, permanent=True, error_code=code),
    ):
        service.dispatch_pending(force=True)
    device.refresh_from_db()
    assert device.is_active
    assert NotificationDelivery.objects.get().status == NotificationDelivery.Status.FAILED


def test_delivery_label_does_not_expose_destination_email() -> None:
    """Nhãn log của outbox dùng ID thay địa chỉ email đích."""
    delivery = NotificationDelivery(channel="EMAIL", target="qa-private@example.invalid")
    assert delivery.target not in str(delivery)
    assert str(delivery.pk) in str(delivery)
