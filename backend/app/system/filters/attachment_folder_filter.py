"""Bộ lọc thư mục theo người tạo."""

import django_filters
from django.db.models import Q, QuerySet

from app.core.filters.core_choice_in_filter import CoreChoiceInFilter
from app.system.models.attachment_folder import AttachmentFolder


class AttachmentFolderFilter(django_filters.FilterSet):
    """Chỉ lọc thu hẹp queryset mà service đã giới hạn quyền."""

    scope = CoreChoiceInFilter(
        choices=(("MINE", "Của tôi"), ("OTHERS", "Của người khác")),
        method="filter_scope",
        help_text="Phạm vi người tạo, nhận nhiều giá trị.",
    )

    def filter_scope(
        self, queryset: QuerySet[AttachmentFolder], name: str, values: list[str]
    ) -> QuerySet[AttachmentFolder]:
        """Thu hẹp các thư mục đã giới hạn quyền theo người tạo.

        Args:
            queryset: Các thư mục service cho phép truy cập.
            name: Tên bộ lọc theo contract django-filter.
            values: Các phạm vi đã hợp lệ; một giá trị mới cần thu hẹp.

        Returns:
            Queryset của mình/người khác hoặc đầu vào khi không cần lọc.
        """
        if len(values) != 1 or self.request is None:
            return queryset
        own = Q(created_by_id=self.request.user.pk)
        return queryset.filter(own if values[0] == "MINE" else ~own)

    class Meta:
        """Khai model và các trường lọc thư mục được phép."""

        model = AttachmentFolder
        fields = ("scope",)
