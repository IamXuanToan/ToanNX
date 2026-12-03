"""Model danh mục dùng chung do người dùng quản lý tại ô chọn."""

from django.conf import settings
from django.db import models
from django.db.models.functions import Lower

from app.core.models.core_model import CoreModel
from app.core.tracking.journal_tracker import JournalTracker


class WorkspaceOption(JournalTracker, CoreModel):
    """Danh mục dùng chung; owner ghi nhận nguồn tạo và giữ dữ liệu cũ."""

    class Kind(models.TextChoices):
        """Nhóm ô chọn sử dụng danh mục."""

        SUBSCRIPTION_CATEGORY = "SUBSCRIPTION_CATEGORY", "Nhóm dịch vụ"
        PAYMENT_METHOD = "PAYMENT_METHOD", "Phương thức thanh toán"
        ASSET_BRAND = "ASSET_BRAND", "Hãng sản xuất"
        ASSET_CATEGORY = "ASSET_CATEGORY", "Phân loại thiết bị"
        ASSET_STATUS = "ASSET_STATUS", "Trạng thái thiết bị"
        ASSET_PURCHASE_CHANNEL = "ASSET_PURCHASE_CHANNEL", "Kênh mua"
        ASSET_WARRANTY_TYPE = "ASSET_WARRANTY_TYPE", "Loại bảo hành"
        VAULT_CATEGORY = "VAULT_CATEGORY", "Phân loại két sắt"
        PAGE_BADGE = "PAGE_BADGE", "Nhãn sản phẩm"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="workspace_options",
        verbose_name="Chủ sở hữu",
        help_text="Người tạo ban đầu; danh mục dùng chung theo quyền, không lọc theo người tạo.",
        db_comment="Chủ sở hữu danh mục",
    )
    name = models.CharField(
        max_length=100, verbose_name="Tên", help_text="Tên hiển thị của danh mục.", db_comment="Tên danh mục"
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
    kind = models.CharField(
        max_length=32,
        choices=Kind.choices,
        verbose_name="Nhóm danh mục",
        help_text="Nhóm danh mục, không đổi sau tạo.",
        db_comment="Nhóm danh mục",
    )
    semantic_code = models.CharField(
        max_length=32,
        blank=True,
        default="",
        verbose_name="Ý nghĩa nghiệp vụ",
        help_text="Mã nền bất biến, tên có thể tùy chỉnh.",
        db_comment="Mã nghiệp vụ cố định",
    )

    class Meta:
        """Thứ tự và tên dùng chung; giữ unique/index legacy theo nguồn tạo để tương thích dữ liệu."""

        db_table = "workspace_option"
        verbose_name = "Danh mục dùng chung"
        verbose_name_plural = verbose_name
        ordering = ("sort_order", "name", "pk")
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                "owner",
                "kind",
                condition=models.Q(deleted_at__isnull=True),
                name="ws_opt_owner_name_alive",
            )
        ]
        indexes = [
            models.Index(
                fields=["owner", "kind", "is_active"],
                condition=models.Q(deleted_at__isnull=True),
                name="ws_opt_owner_active_idx",
            )
        ]

    def __str__(self) -> str:
        """Lấy tên hiển thị trong nhật ký.

        Returns:
            Tên danh mục, không truy vấn thêm dữ liệu.
        """
        return self.name
