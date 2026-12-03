"""Bộ lọc danh sách vai trò (django-filter). Mọi bộ lọc nhận nhiều giá trị phân tách bằng dấu phẩy."""

import django_filters

from app.core.filters.core_boolean_in_filter import CoreBooleanInFilter
from app.core.filters.core_choice_in_filter import CoreChoiceInFilter
from app.system.models.role import Role, RoleAutoGrant


class RoleFilter(django_filters.FilterSet):
    """Bộ lọc vai trò theo trạng thái, loại hệ thống và chính sách tự cấp quyền."""

    is_active = CoreBooleanInFilter(help_text="Trạng thái hoạt động, nhiều giá trị: `true,false`.")
    is_system = CoreBooleanInFilter(help_text="Vai trò hệ thống, nhiều giá trị: `true,false`.")
    auto_grant = CoreChoiceInFilter(
        choices=RoleAutoGrant.choices,
        help_text="Chính sách tự cấp quyền, nhiều giá trị: `none,all,read_only`.",
    )

    class Meta:
        """Chỉ công bố bộ lọc đa giá trị cho trạng thái và chính sách của Role."""

        model = Role
        fields = ("is_active", "is_system", "auto_grant")
