"""Repository trang tùy chỉnh."""

from typing import Any

from django.db.models import QuerySet
from django.db.models.functions import Lower

from app.core.repositories.core_repository import CoreRepository
from app.utilities.models.page import Page


class PageRepository(CoreRepository[Page]):
    """Truy cập trang chưa xóa mềm (kèm đường dẫn giữa, owner, ảnh — không N+1)."""

    model = Page

    def indexable_queryset(self) -> QuerySet[Page]:
        """Chọn trang công khai với đường dẫn chưa xóa cho metadata và sitemap.

        Returns:
            QuerySet trang đã xuất bản và chưa xóa mềm, có đường dẫn còn hiệu lực.
        """
        return self.get_queryset().filter(status=Page.Status.PUBLISHED, path__deleted_at__isnull=True)

    def sitemap_count(self) -> int:
        """Đếm số URL đủ điều kiện lập sitemap.

        Returns:
            Số trang trong tập indexable_queryset, thực hiện truy vấn đếm tại DB.
        """
        return self.indexable_queryset().count()

    def sitemap_rows(self, offset: int, limit: int) -> list[dict[str, Any]]:
        """Đọc một phần sitemap có giới hạn, không tải nội dung trang.

        Args:
            offset: Vị trí bắt đầu, tính từ 0 trong danh sách sắp theo khóa chính.
            limit: Số trang tối đa cần lấy.

        Returns:
            Danh sách dict gồm path__segment, slug và updated_at để tạo URL sitemap.
        """
        return [
            dict(row)
            for row in (
                self.indexable_queryset()
                .order_by("pk")
                .values("path__segment", "slug", "updated_at")[offset : offset + limit]
            )
        ]

    def get_queryset(self) -> QuerySet[Page]:
        """Chọn trang chưa xóa mềm kèm các quan hệ phục vụ hiển thị.

        Returns:
            QuerySet có select_related đường dẫn, chủ sở hữu và các ảnh của trang.
        """
        return super().get_queryset().select_related("path", "owner", "avatar", "cover", "background_image")

    def list_active_donation_pages(self) -> QuerySet[Page]:
        """Chọn trang DONATION chưa xóa mềm dùng để tra cứu webhook token.

        Returns:
            QuerySet trang quyên góp chưa xóa, không lọc theo trạng thái xuất bản.
        """
        return self.filter(page_type=Page.PageType.DONATION)

    def find_published_by_id(self, page_id: Any) -> Page | None:
        """Tìm trang đã xuất bản theo UUID.

        Args:
            page_id: Khóa chính của trang cần tìm.

        Returns:
            Trang đã xuất bản và chưa xóa mềm, hoặc None nếu không tìm thấy.
        """
        return self.find_one(id=page_id, status=Page.Status.PUBLISHED)

    def list_stale_for_owner(self, owner_id: Any, cutoff: Any, *, limit: int = 15) -> list[Page]:
        """Lấy các trang của một chủ sở hữu được cập nhật trước mốc cutoff.

        Args:
            owner_id: Khóa chính người sở hữu trang.
            cutoff: Mốc thời gian cập nhật dùng làm cận trên, không gồm chính mốc đó.
            limit: Số trang tối đa cần lấy, mặc định 15.

        Returns:
            Danh sách trang chưa xóa mềm, cũ nhất trước, không lọc trạng thái xuất bản.
        """
        return list(
            self.get_queryset()
            .filter(owner_id=owner_id, updated_at__lt=cutoff)
            .order_by("updated_at")[:limit]
        )

    def find_by_url(self, segment: str, slug: str) -> Page | None:
        """Trang theo URL công khai `/<segment>/<slug>` (không phân biệt hoa thường).

        Args:
            segment: Đoạn đường dẫn giữa.
            slug: Slug trang.

        Returns:
            Trang hoặc None.
        """
        return (
            self.get_queryset()
            .annotate(segment_ci=Lower("path__segment"), slug_ci=Lower("slug"))
            .filter(segment_ci=segment.lower(), slug_ci=slug.lower(), path__deleted_at__isnull=True)
            .first()
        )
