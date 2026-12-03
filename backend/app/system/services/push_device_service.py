"""Thiết bị nhận thông báo trình duyệt (token FCM) của từng người."""

from typing import Any

from django.db import transaction
from django.utils import timezone

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.system.constants.notification_error_code import NotificationErrorCode
from app.system.models.push_device import PushDevice
from app.system.repositories.push_device_repository import PushDeviceRepository
from app.system.services.fcm_client import FcmClient


class PushDeviceService:
    """Upsert theo token: một trình duyệt chỉ thuộc người đang đăng nhập trên nó."""

    def __init__(
        self, repository: PushDeviceRepository | None = None, fcm_client: FcmClient | None = None
    ) -> None:
        """Khởi tạo lớp dữ liệu và client chỉ dùng kiểm cấu hình.

        Args:
            repository: Repository thiết bị; mặc định dùng PostgreSQL của hệ thống.
            fcm_client: Client Firebase; các thao tác đăng ký/gỡ không gửi thông báo ra ngoài.
        """
        self.repository = repository or PushDeviceRepository()
        self.fcm_client = fcm_client or FcmClient()

    def is_configured(self) -> bool:
        """Kiểm cấu hình Firebase mà không gọi nhà cung cấp.

        Returns:
            True khi hệ thống có đủ cấu hình gửi push.
        """
        return self.fcm_client.is_configured()

    def list_for(self, actor: Any) -> list[PushDevice]:
        """Lấy thiết bị đang hoạt động của tài khoản hiện tại.

        Args:
            actor: Người dùng đã xác thực.

        Returns:
            Danh sách thiết bị chưa bị xóa, đúng chủ và đang hoạt động.
        """
        return list(self.repository.filter(user_id=actor.pk, is_active=True))

    @transaction.atomic
    def register(self, actor: Any, token: str, label: str, user_agent: str) -> PushDevice:
        """Upsert có khóa theo token, chuyển chủ cho tài khoản đang dùng trình duyệt.

        Args:
            actor: Người dùng đã xác thực sở hữu lần đăng ký này.
            token: Token FCM đã được serializer kiểm tra, không ghi log.
            label: Nhãn thiết bị, giới hạn 120 ký tự.
            user_agent: User agent để chẩn đoán thiết bị, giới hạn 500 ký tự.

        Returns:
            Thiết bị được tạo hoặc cập nhật, gồm token legacy đã xóa mềm.

        Raises:
            BusinessRuleError: Firebase chưa được cấu hình.
            ConflictError: Dữ liệu vi phạm ràng buộc ngoài khóa token được upsert.
        """
        if not self.is_configured():
            raise BusinessRuleError("Chưa cấu hình Firebase.", code=NotificationErrorCode.PUSH_NOT_CONFIGURED)
        now = timezone.now()
        fields = {
            "user": actor,
            "label": label[:120],
            "user_agent": user_agent[:500],
            "is_active": True,
            "last_seen_at": now,
            "deleted_at": None,
            "deleted_by": None,
        }
        device, _ = self.repository.update_or_create(
            fcm_token=token, defaults=fields, actor=actor, include_deleted=True
        )
        return device

    @transaction.atomic
    def unregister(self, actor: Any, token: str) -> None:
        """Gỡ token còn thuộc actor ngay tại thời điểm xóa.

        Args:
            actor: Tài khoản đang đăng xuất hoặc tắt thông báo.
            token: Token FCM của trình duyệt, không ghi log.
        """
        # Token thiết bị là dữ liệu vận hành tạm, không cần giữ sau khi gỡ. DELETE có điều kiện chủ
        # tránh xóa thiết bị đã chuyển cho tài khoản khác giữa bước đọc và ghi.
        self.repository.hard_delete_where(fcm_token=token, user_id=actor.pk)

    def deactivate(self, device_id: Any) -> None:
        """Tắt thiết bị khi FCM xác nhận token hết hạn hoặc không hợp lệ.

        Args:
            device_id: ID thiết bị đã được dispatcher gửi; không tồn tại thì bỏ qua.
        """
        device = self.repository.find_by_id(device_id)
        if device is not None:
            self.repository.update(device, is_active=False)

    def cleanup_stale(self, before: Any) -> int:
        """Dọn dữ liệu vận hành đã quá hạn, không giữ token thiết bị không còn được dùng.

        Args:
            before: Mốc last_seen_at cũ nhất còn được giữ.

        Returns:
            Tổng bản ghi bị xóa theo cascade của Django.
        """
        return self.repository.hard_delete_where(last_seen_at__lt=before)
