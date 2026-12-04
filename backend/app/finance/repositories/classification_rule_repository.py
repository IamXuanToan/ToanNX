"""Lớp truy cập dữ liệu cho ClassificationRule."""

from typing import Any

from django.db.models import QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.finance.models.classification_rule import ClassificationRule


class ClassificationRuleRepository(CoreRepository[ClassificationRule]):
    """Truy cập dữ liệu ClassificationRule."""

    model = ClassificationRule

    def get_queryset(self) -> QuerySet[ClassificationRule]:
        """Kèm người tạo và nền tảng để serializer/engine không truy vấn từng dòng.

        Returns:
            QuerySet bản ghi còn sống với hai quan hệ select_related.
        """
        return super().get_queryset().select_related("owner", "platform")

    def active_for(self, owner_id: Any) -> list[ClassificationRule]:
        """Lấy quy tắc dùng chung đang bật theo thứ tự ưu tiên.

        Args:
            owner_id: Ngữ cảnh tương thích với caller cũ; không lọc danh mục theo owner.

        Returns:
            Danh sách đã tải nền tảng/người tạo, ưu tiên giảm dần rồi thời điểm tạo tăng dần.
        """
        return list(self.get_queryset().filter(is_active=True).order_by("-priority", "created_at"))
