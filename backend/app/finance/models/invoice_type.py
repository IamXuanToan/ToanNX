"""Model loại hóa đơn do người dùng quản lý tại ô chọn."""

from django.conf import settings
from django.db import models
from django.db.models.functions import Lower

from app.core.models.core_model import CoreModel
from app.core.tracking.journal_tracker import JournalTracker


class InvoiceType(JournalTracker, CoreModel):
    """Danh mục dùng chung, giữ người tạo ban đầu và ngữ nghĩa của chứng từ tham chiếu."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="invoice_types",
        verbose_name="Người tạo ban đầu",
        help_text="Người tạo ban đầu; danh mục dùng chung theo quyền CRUD.",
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
    semantic_code = models.CharField(
        max_length=32,
        blank=True,
        default="",
        verbose_name="Ý nghĩa nghiệp vụ",
        help_text="Mã nền bất biến, tên có thể tùy chỉnh.",
        db_comment="Mã nghiệp vụ cố định",
    )

    class Meta:
        """Cấu hình bảng và ràng buộc tương thích danh mục có người tạo ban đầu."""

        db_table = "finance_invoice_type"
        verbose_name = "Loại hóa đơn"
        verbose_name_plural = verbose_name
        ordering = ("sort_order", "name", "pk")
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                "owner",
                condition=models.Q(deleted_at__isnull=True),
                name="fin_invtype_owner_name_alive",
            )
        ]
        indexes = [
            models.Index(
                fields=["owner", "is_active"],
                condition=models.Q(deleted_at__isnull=True),
                name="fin_invtype_owner_active_idx",
            )
        ]

    def __str__(self) -> str:
        """Lấy tên dùng trong nhật ký.

        Returns:
            Tên hiển thị hiện tại của loại hóa đơn.
        """
        return self.name
