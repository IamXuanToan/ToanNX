"""Lớp truy cập dữ liệu cho PlatformTaxRate."""

from datetime import date
from typing import Any

from django.db.models import QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.finance.models.platform_tax_rate import PlatformTaxRate


class PlatformTaxRateRepository(CoreRepository[PlatformTaxRate]):
    """Truy cập dữ liệu PlatformTaxRate."""

    model = PlatformTaxRate

    def resolve(self, platform_id: Any, day: date) -> PlatformTaxRate | None:
        """Mốc có `effective_from` lớn nhất mà `<= day`.

        Args:
            platform_id: Khóa chính nền tảng thu nhập cần tra cứu.
            day: Ngày tham chiếu dùng khi chọn dữ liệu có hiệu lực.

        Returns:
            Bản ghi PlatformTaxRate phù hợp điều kiện tra cứu, hoặc None khi không tìm thấy.
        """
        return (
            self.get_queryset()
            .filter(platform_id=platform_id, effective_from__lte=day)
            .order_by("-effective_from")
            .first()
        )

    def for_platform(self, platform_id: Any) -> QuerySet[PlatformTaxRate]:
        """Lịch sử của nền tảng, mới nhất trước.

        Args:
            platform_id: Khóa chính nền tảng thu nhập cần tra cứu.

        Returns:
            QuerySet PlatformTaxRate với điều kiện platform_id; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        return self.get_queryset().filter(platform_id=platform_id).order_by("-effective_from")
