"""Liên kết Telegram cá nhân và nhóm nhận thông báo qua bot ENV chung, xác minh bằng mã ngắn hạn."""

from django.conf import settings
from django.db import models

from app.core.models.core_model import CoreModel
from app.core.tracking.journal_tracker import JournalTracker


class TelegramChat(JournalTracker, CoreModel):
    """Đăng ký: tạo mã 10 phút → thêm bot chung qua `startgroup` → Webhook/Kiểm tra → lưu chat id."""

    journal_fields = ("title", "status", "is_active", "group_reply_mode")

    class Status(models.TextChoices):
        """Trạng thái."""

        PENDING = "pending", "Chờ thêm bot"
        ACTIVE = "active", "Hoạt động"
        UNREACHABLE = "unreachable", "Không gửi được"
        REMOVED = "removed", "Bot đã bị xóa"

    class GroupReplyMode(models.TextChoices):
        """Chế độ phản hồi AI trong nhóm Telegram."""

        MENTION_ONLY = "mention_only", "Chỉ trả lời khi @mention / reply / lệnh"
        ALL_MESSAGES = "all_messages", "Đọc và trả lời mọi tin nhắn"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="telegram_chats",
        verbose_name="Chủ",
        help_text="Người dùng sở hữu nơi nhận.",
        db_comment="Chủ nơi nhận",
    )
    chat_id = models.CharField(
        max_length=64,
        null=True,
        blank=True,
        verbose_name="Chat id",
        help_text="Id chat Telegram (có sau khi xác minh).",
        db_comment="Id chat Telegram",
    )
    title = models.CharField(
        max_length=255,
        blank=True,
        default="",
        verbose_name="Tên",
        help_text="Tên nhóm.",
        db_comment="Tên nhóm",
    )
    chat_type = models.CharField(
        max_length=32,
        blank=True,
        default="",
        verbose_name="Loại",
        help_text="group/supergroup/private.",
        db_comment="Loại chat",
    )
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.PENDING,
        verbose_name="Trạng thái",
        help_text="Trạng thái.",
        db_comment="pending | active | unreachable | removed",
    )
    is_active = models.BooleanField(
        default=True, verbose_name="Đang bật", help_text="Tắt để ngừng gửi.", db_comment="Đang bật"
    )
    group_reply_mode = models.CharField(
        max_length=20,
        choices=GroupReplyMode.choices,
        default=GroupReplyMode.MENTION_ONLY,
        verbose_name="Chế độ trả lời nhóm",
        help_text="Chế độ phản hồi AI trong nhóm: chỉ @mention hoặc đọc mọi tin nhắn.",
        db_comment="mention_only | all_messages",
    )
    registration_kind = models.CharField(
        max_length=8,
        choices=(("group", "Nhóm"), ("private", "Cá nhân")),
        default="group",
        verbose_name="Kiểu đăng ký",
        help_text="Kiểu deep link dùng để tiếp tục đăng ký.",
        db_comment="group | private",
    )
    registration_code = models.CharField(
        max_length=32,
        null=True,
        blank=True,
        verbose_name="Mã đăng ký",
        help_text="Mã gửi kèm /start.",
        db_comment="Mã đăng ký",
    )
    registration_expires_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Mã hết hạn",
        help_text="Hạn mã đăng ký.",
        db_comment="Hạn mã đăng ký",
    )
    last_verified_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name="Xác minh lần cuối",
        help_text="Lần cuối xác minh.",
        db_comment="Lần cuối xác minh",
    )
    last_error_code = models.CharField(
        max_length=64,
        blank=True,
        default="",
        verbose_name="Lỗi gần nhất",
        help_text="Mã lỗi gần nhất.",
        db_comment="Mã lỗi gần nhất",
    )
    bot_can_send_messages = models.BooleanField(
        null=True,
        default=None,
        verbose_name="Bot có thể gửi tin",
        help_text="Quyền gửi được xác minh từ Telegram; trống nếu chưa kiểm tra.",
        db_comment="Bot có quyền gửi tin",
    )
    bot_can_read_all_messages = models.BooleanField(
        null=True,
        default=None,
        verbose_name="Bot đọc mọi tin nhóm",
        help_text="Bot là quản trị viên hoặc đã tắt Privacy Mode; trống nếu chưa kiểm tra.",
        db_comment="Bot có thể nhận mọi tin nhóm",
    )

    class Meta:
        """Khai báo bảng, thứ tự và ràng buộc lưu trữ của model TelegramChat."""

        db_table = "system_telegram_chat"
        indexes = (
            models.Index(
                fields=("owner", "status"),
                condition=models.Q(deleted_at__isnull=True),
                name="ix_telegram_chat_owner_status",
            ),
        )
        constraints = (
            models.UniqueConstraint(
                fields=("chat_id",),
                condition=models.Q(chat_type="private", status="active", deleted_at__isnull=True),
                name="uq_telegram_private_identity",
            ),
            models.UniqueConstraint(
                fields=("owner",),
                condition=models.Q(chat_type="private", status="active", deleted_at__isnull=True),
                name="uq_telegram_private_owner",
            ),
            models.UniqueConstraint(
                fields=("registration_code",),
                condition=models.Q(registration_code__isnull=False, deleted_at__isnull=True),
                name="uq_telegram_registration_live",
            ),
            models.UniqueConstraint(
                fields=("owner", "chat_id"),
                condition=models.Q(chat_id__isnull=False, deleted_at__isnull=True),
                name="uq_telegram_chat_owner_chat",
            ),
        )
        verbose_name = "Nhóm Telegram"
        verbose_name_plural = "Nhóm Telegram"

    def __str__(self) -> str:
        """Tên nhóm.

        Returns:
            Nhãn văn bản dùng để nhận diện bản ghi trong log và giao diện quản trị.
        """
        return self.title or str(self.chat_id or self.registration_code)
