"""Bộ lọc giao dịch thu nhập."""

from typing import Any

import django_filters
from django.db.models import Q, QuerySet

from app.core.filters.core_boolean_in_filter import CoreBooleanInFilter
from app.core.filters.core_choice_in_filter import CoreChoiceInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.finance.models.income import Income

NEEDS_REVIEW = Q(amount_status=Income.AmountStatus.UNKNOWN) | Q(
    tax_status__in=(Income.TaxStatus.UNCLASSIFIED, Income.TaxStatus.NO_RATE)
)


class IncomeFilter(django_filters.FilterSet):
    """Năm/tháng theo ngày VN; bộ lọc nhiều giá trị phân tách dấu phẩy."""

    year = django_filters.NumberFilter(field_name="received_date", lookup_expr="year", help_text="Năm.")
    month = django_filters.NumberFilter(field_name="received_date", lookup_expr="month", help_text="Tháng.")
    date = django_filters.DateFilter(field_name="received_date", help_text="Ngày (kiểm trùng khi nhập tay).")
    amount = django_filters.NumberFilter(field_name="amount", help_text="VNĐ thực nhận (kiểm trùng).")
    owner = CoreUUIDInFilter(field_name="owner_id", help_text="Người dùng sở hữu; nhiều giá trị.")
    platform = CoreUUIDInFilter(field_name="platform_id", help_text="Nền tảng; nhiều giá trị.")
    currency = CoreUUIDInFilter(field_name="currency_id", help_text="Tiền tệ; nhiều giá trị.")
    tax_status = CoreChoiceInFilter(
        choices=Income.TaxStatus.choices, help_text="Trạng thái thuế; nhiều giá trị."
    )
    source = CoreChoiceInFilter(choices=Income.Source.choices, help_text="Nguồn; nhiều giá trị.")
    amount_status = CoreChoiceInFilter(choices=Income.AmountStatus.choices, help_text="Trạng thái số tiền.")
    tax_withheld = CoreBooleanInFilter(help_text="Đã khấu trừ.")
    is_tax_manual = CoreBooleanInFilter(help_text="Thuế nhập tay.")
    tax_rate = django_filters.NumberFilter(field_name="tax_rate", help_text="% khấu trừ.")
    needs_review = django_filters.BooleanFilter(method="filter_needs_review", help_text="Cần xử lý.")
    has_invoice = django_filters.BooleanFilter(method="filter_has_invoice", help_text="Có chứng từ.")

    class Meta:
        """Khai báo field bộ lọc tự sinh và các bộ lọc đa giá trị của Income."""

        model = Income
        fields = (
            "year",
            "month",
            "owner",
            "platform",
            "currency",
            "tax_status",
            "source",
            "amount_status",
            "tax_withheld",
        )

    def filter_needs_review(self, queryset: QuerySet[Income], name: str, value: Any) -> QuerySet[Income]:
        """Chọn hoặc loại thu nhập có số tiền chưa rõ, chưa nhận diện hoặc thiếu mốc thuế.

        Args:
            queryset: QuerySet đã giới hạn owner ở lớp gọi.
            name: Tên field bộ lọc do django-filter truyền, không dùng trong điều kiện suy ra.
            value: True lấy nhóm cần xử lý; False loại nhóm đó.

        Returns:
            QuerySet giữ nguyên phạm vi truy cập và áp điều kiện cần xử lý.
        """
        return queryset.filter(NEEDS_REVIEW) if value else queryset.exclude(NEEDS_REVIEW)

    def filter_has_invoice(self, queryset: QuerySet[Income], name: str, value: Any) -> QuerySet[Income]:
        """Lọc theo việc có ít nhất một chứng từ chưa xóa mềm.

        Args:
            queryset: QuerySet đã giới hạn owner ở lớp gọi.
            name: Tên field bộ lọc do django-filter truyền, không dùng trực tiếp.
            value: True lấy thu nhập có chứng từ sống; False lấy phần còn lại.

        Returns:
            QuerySet đã lọc, không lặp thu nhập khi có nhiều chứng từ.
        """
        linked = Q(invoices__isnull=False, invoices__deleted_at__isnull=True)
        return queryset.filter(linked).distinct() if value else queryset.exclude(linked)
