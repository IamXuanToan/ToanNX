"""Bộ lọc OR giữa mã enum cũ và UUID danh mục tự tạo."""

from typing import Any
from uuid import UUID

import django_filters
from django.db.models import Q, QuerySet

from app.core.exceptions.validation_error import ValidationError
from app.core.filters.core_in_filter_mixin import CoreInFilterMixin


class CoreReferenceChoiceInFilter(CoreInFilterMixin, django_filters.BaseInFilter, django_filters.CharFilter):
    """Giữ API enum cũ đồng thời nhận UUID trong cùng ô chọn nhiều."""

    def __init__(self, *args: Any, reference_field: str, choices: Any, **kwargs: Any) -> None:
        self.reference_field = reference_field
        self.legacy_values = {str(value) for value, _label in choices}
        super().__init__(*args, **kwargs)

    def filter(self, qs: QuerySet[Any], value: Any) -> QuerySet[Any]:
        """Không tra danh mục bằng DB; queryset cha vẫn giữ giới hạn owner."""
        self.ensure_max_values(value)
        if not value:
            return qs
        legacy, references = [], []
        for raw in value:
            if raw in self.legacy_values:
                legacy.append(raw)
            else:
                try:
                    references.append(UUID(raw))
                except (ValueError, TypeError, AttributeError) as exc:
                    raise ValidationError(
                        details={self.field_name: ["Mã phân loại hoặc UUID không hợp lệ."]}
                    ) from exc
        return qs.filter(
            Q(**{f"{self.field_name}__in": legacy}) | Q(**{f"{self.reference_field}__in": references})
        )
