"""Bộ lọc danh mục cá nhân."""

import django_filters

from app.core.filters.core_boolean_in_filter import CoreBooleanInFilter
from app.core.filters.core_choice_in_filter import CoreChoiceInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.workspace.models.workspace_option import WorkspaceOption


class WorkspaceOptionFilter(django_filters.FilterSet):
    """Lọc theo trạng thái, owner và nhóm được phép."""

    owner = CoreUUIDInFilter(field_name="owner_id")
    is_active = CoreBooleanInFilter()
    kind = CoreChoiceInFilter(choices=WorkspaceOption.Kind.choices)

    class Meta:
        """Khai báo model WorkspaceOption và các trường được phép lọc."""

        model = WorkspaceOption
        fields = ("owner", "is_active", "kind")
