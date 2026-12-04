"""Bộ lọc loại hóa đơn."""

import django_filters

from app.core.filters.core_boolean_in_filter import CoreBooleanInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.finance.models.invoice_type import InvoiceType


class InvoiceTypeFilter(django_filters.FilterSet):
    """Lọc theo trạng thái, owner và nhóm được phép."""

    owner = CoreUUIDInFilter(field_name="owner_id")
    is_active = CoreBooleanInFilter()

    class Meta:
        """Khai báo model InvoiceType và các trường được phép lọc."""

        model = InvoiceType
        fields = ("owner", "is_active")
