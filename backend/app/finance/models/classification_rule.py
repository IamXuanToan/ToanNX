"""Quy tắc nhận diện: regex trên nội dung chuyển khoản đã chuẩn hóa → nền tảng."""

from django.conf import settings
from django.db import models

from app.core.models.core_model import CoreModel
from app.core.tracking.journal_tracker import JournalTracker


class ClassificationRule(JournalTracker, CoreModel):
    """Danh mục quy tắc dùng chung: ưu tiên lớn thắng, bằng nhau thì mục tạo trước thắng."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="finance_rules",
        verbose_name="Chủ",
        help_text="Người tạo ban đầu; quyền thao tác theo danh mục dùng chung.",
        db_comment="Chủ",
    )
    name = models.CharField(max_length=150, verbose_name="Tên", help_text="Tên quy tắc.", db_comment="Tên")
    platform = models.ForeignKey(
        "finance.Platform",
        on_delete=models.CASCADE,
        related_name="rules",
        verbose_name="Nền tảng",
        help_text="Nền tảng gán khi khớp.",
        db_comment="Nền tảng",
    )
    pattern = models.CharField(
        max_length=500,
        verbose_name="Regex",
        help_text="So trên nội dung đã bỏ dấu, viết hoa.",
        db_comment="Biểu thức regex",
    )
    priority = models.IntegerField(
        default=100, verbose_name="Ưu tiên", help_text="Lớn thắng.", db_comment="Ưu tiên"
    )
    is_active = models.BooleanField(
        default=True, verbose_name="Đang bật", help_text="Tắt để bỏ qua.", db_comment="Đang bật"
    )

    class Meta:
        """Bảng và thứ tự ưu tiên mặc định của danh mục nhận diện."""

        db_table = "finance_classification_rule"
        verbose_name = "Quy tắc nhận diện"
        verbose_name_plural = "Quy tắc nhận diện"
        ordering = ("-priority", "created_at")

    def __str__(self) -> str:
        """Trả tên quy tắc cho nhật ký và lựa chọn quản trị.

        Returns:
            Tên hiển thị không chứa nội dung giao dịch.
        """
        return self.name
