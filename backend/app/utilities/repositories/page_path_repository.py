"""Repository đường dẫn giữa."""

from typing import Any

from django.db.models import Count, Q, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.utilities.models.page_path import PagePath


class PagePathRepository(CoreRepository[PagePath]):
    """Đường dẫn giữa chưa xóa, kèm số trang còn tồn tại."""

    model = PagePath

    def get_queryset(self) -> QuerySet[PagePath]:
        """Chọn đường dẫn chưa xóa mềm kèm số trang còn tồn tại.

        Returns:
            QuerySet đường dẫn có page_count, chỉ đếm các trang chưa xóa mềm.
        """
        return (
            super()
            .get_queryset()
            .annotate(page_count=Count("pages", filter=Q(pages__deleted_at__isnull=True)))
        )

    def find_by_segment(self, segment: str) -> PagePath | None:
        """Tìm đường dẫn giữa theo segment, không phân biệt chữ hoa thường.

        Args:
            segment: Đoạn đường dẫn giữa cần tìm, không bao gồm dấu gạch chéo.

        Returns:
            Đường dẫn chưa xóa mềm kèm page_count, hoặc None nếu không tồn tại.
        """
        return self.get_queryset().filter(segment__iexact=segment).first()

    def has_pages(self, path_id: Any) -> bool:
        """Đường dẫn còn trang (kể cả trang đã xóa mềm, vì FK PROTECT và URL không dùng lại).

        Args:
            path_id: Id đường dẫn.

        Returns:
            True nếu còn trang tham chiếu.
        """
        return PagePath.objects.filter(pk=path_id, pages__isnull=False).exists()
