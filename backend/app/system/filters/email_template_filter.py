"""Bộ lọc cho danh sách EmailTemplate."""

from typing import Any

import django_filters

from app.core.filters.core_char_in_filter import CoreCharInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.system.models.email_template import EmailTemplate
from app.system.services.email_template_service import EmailTemplateService


class EmailTemplateFilter(django_filters.FilterSet):
    """Lọc theo trạng thái, phạm vi, nhóm, ngôn ngữ, chủ sở hữu và chế độ Client Portal."""

    status = CoreCharInFilter(field_name="status")
    scope = CoreCharInFilter(field_name="scope")
    category = CoreCharInFilter(field_name="category")
    locale = CoreCharInFilter(field_name="locale")
    owner = CoreUUIDInFilter(field_name="owner_id")
    portal_only = django_filters.BooleanFilter(method="filter_portal_only")

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        """Khởi tạo service giữ phạm vi Portal dùng chung với trang chi tiết.

        Args:
            *args: Tham số FilterSet.
            **kwargs: Dữ liệu lọc, queryset và request hiện tại.
        """
        super().__init__(*args, **kwargs)
        self.email_template_service = EmailTemplateService()

    class Meta:
        """Khai báo model và trường lọc."""

        model = EmailTemplate
        fields = ("status", "scope", "category", "locale", "owner", "portal_only")

    def filter_portal_only(self, queryset: Any, name: str, value: bool) -> Any:
        """Giữ cùng phạm vi Portal với API chi tiết, kể cả người dùng Admin.

        Args:
            queryset: Tập mẫu đã qua các bộ lọc khác.
            name: Tên bộ lọc do django-filter truyền.
            value: Bật giới hạn Portal.

        Returns:
            Queryset giao với tập mẫu Portal hoặc tập gốc khi không bật.
        """
        if not value:
            return queryset
        request = getattr(self, "request", None)
        user = getattr(request, "user", None) if request is not None else None
        if user is None or not user.is_authenticated:
            return queryset.none()
        return queryset & self.email_template_service.get_queryset_for_portal(user)
