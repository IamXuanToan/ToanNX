"""Bộ lọc hóa đơn / chứng từ."""

import django_filters

from app.core.filters.core_reference_choice_in_filter import CoreReferenceChoiceInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.finance.models.invoice import Invoice


class InvoiceFilter(django_filters.FilterSet):
    """Năm theo ngày lập, loại, nền tảng."""

    year = django_filters.NumberFilter(field_name="issued_on", lookup_expr="year", help_text="Năm.")
    owner = CoreUUIDInFilter(field_name="owner_id", help_text="Người dùng sở hữu; nhiều giá trị.")
    doc_type = CoreReferenceChoiceInFilter(
        reference_field="doc_type_ref_id", choices=Invoice.DocType.choices, help_text="Loại; nhiều giá trị."
    )
    platform = CoreUUIDInFilter(field_name="platform_id", help_text="Nền tảng; nhiều giá trị.")

    doc_type_ref = CoreUUIDInFilter(field_name="doc_type_ref_id", help_text="Loại hóa đơn cá nhân.")

    class Meta:
        """Khai báo model Invoice và các trường được phép lọc."""

        model = Invoice
        fields = ("year", "owner", "doc_type", "platform")
