"""Áp dụng chung filter/search vào queryset thu nhập đã giới hạn quyền."""

from typing import Any

from django.db.models import Q, QuerySet
from django.utils.text import smart_split, unescape_string_literal

from app.core.exceptions.validation_error import ValidationError
from app.finance.filters.income_filter import IncomeFilter
from app.finance.models.income import Income


class ReportQueryRepository:
    """Dùng lại bộ lọc Income và cách chia từ tìm kiếm của DRF SearchFilter."""

    def filtered(self, queryset: QuerySet[Income], params: dict[str, Any]) -> QuerySet[Income]:
        """Không phân trang; bỏ prefetch chứng từ khi không render danh sách.

        Args:
            queryset: QuerySet nguồn đã được caller chọn hoặc giới hạn phạm vi.
            params: Tham số lọc hoặc tham số request theo tên.

        Returns:
            QuerySet Income theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        data = {
            key: ",".join(map(str, value)) if isinstance(value, list) else value
            for key, value in params.items()
            if value is not None
        }
        filters = IncomeFilter(data, queryset=queryset)
        if not filters.is_valid():
            raise ValidationError(details=dict(filters.errors))
        queryset = filters.qs
        for term in smart_split(str(params.get("search") or "")):
            if term.startswith(('"', "'")) and term[0] == term[-1]:
                term = unescape_string_literal(term)
            for part in term.split(","):
                part = part.strip()
                if part:
                    queryset = queryset.filter(
                        Q(content__icontains=part)
                        | Q(reference_code__icontains=part)
                        | Q(note__icontains=part)
                    )
        return queryset

    def export_rows(self, queryset: QuerySet[Income], limit: int) -> list[Income]:
        """Một snapshot, không tải chứng từ hay URL file riêng tư.

        Args:
            queryset: QuerySet nguồn đã được caller chọn hoặc giới hạn phạm vi.
            limit: Số phần tử tối đa cần lấy hoặc xử lý.

        Returns:
            Các Income theo received_at rồi pk tăng dần; lấy tối đa limit + 1 để caller phát hiện vượt giới
                hạn xuất.
        """
        return list(queryset.prefetch_related(None).order_by("received_at", "pk")[: limit + 1])
