"""Model nhà cung cấp do người dùng quản lý tại ô chọn."""

from django.conf import settings
from django.db import models
from django.db.models.functions import Lower

from app.core.models.core_model import CoreModel
from app.core.tracking.journal_tracker import JournalTracker


class SubscriptionProvider(JournalTracker, CoreModel):
    """Danh mục riêng theo owner, giữ ngữ nghĩa cũ cho tài nguyên tham chiếu."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="subscription_providers",
        verbose_name="Chủ sở hữu",
        help_text="Người sở hữu danh mục.",
        db_comment="Chủ sở hữu danh mục",
    )
    name = models.CharField(
        max_length=150, verbose_name="Tên", help_text="Tên hiển thị của danh mục.", db_comment="Tên danh mục"
    )
    is_active = models.BooleanField(
        default=True,
        verbose_name="Đang sử dụng",
        help_text="Tắt để không chọn vào bản ghi mới.",
        db_comment="Trạng thái sử dụng",
    )
    sort_order = models.PositiveSmallIntegerField(
        default=0,
        verbose_name="Thứ tự",
        help_text="Thứ tự hiển thị trong ô chọn.",
        db_comment="Thứ tự danh mục",
    )
    default_manage_url = models.URLField(
        max_length=2048,
        blank=True,
        default="",
        verbose_name="Trang quản lý dịch vụ",
        help_text="URL HTTP/HTTPS gợi ý khi chọn nhà cung cấp.",
        db_comment="Trang quản lý mặc định",
    )

    class Meta:
        """Khai báo bảng, thứ tự và ràng buộc lưu trữ của model SubscriptionProvider."""

        db_table = "workspace_subscription_provider"
        verbose_name = "Nhà cung cấp"
        verbose_name_plural = verbose_name
        ordering = ("sort_order", "name", "pk")
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                "owner",
                condition=models.Q(deleted_at__isnull=True),
                name="ws_provider_owner_name_alive",
            )
        ]
        indexes = [
            models.Index(
                fields=["owner", "is_active"],
                condition=models.Q(deleted_at__isnull=True),
                name="ws_provider_owner_active_idx",
            )
        ]

    def __str__(self) -> str:
        """Tên hiển thị trong nhật ký.

        Returns:
            Nhãn văn bản dùng để nhận diện bản ghi trong log và giao diện quản trị.
        """
        return self.name
