"""Bộ lọc nhà cung cấp."""

import django_filters

from app.core.filters.core_boolean_in_filter import CoreBooleanInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.workspace.models.subscription_provider import SubscriptionProvider


class SubscriptionProviderFilter(django_filters.FilterSet):
    """Lọc theo trạng thái, owner và nhóm được phép."""

    owner = CoreUUIDInFilter(field_name="owner_id")
    is_active = CoreBooleanInFilter()

    class Meta:
        """Khai báo model SubscriptionProvider và các trường được phép lọc."""

        model = SubscriptionProvider
        fields = ("owner", "is_active")
