"""Repository liên kết rút gọn."""

from typing import Any

from django.db.models import Count, F, Q, QuerySet, Sum
from django.db.models.functions import Lower
from django.utils import timezone

from app.core.repositories.core_repository import CoreRepository
from app.utilities.models.short_link import ShortLink

_DASHBOARD_TOP_LIMIT = 5


class ShortLinkRepository(CoreRepository[ShortLink]):
    """Truy cập liên kết chưa xóa mềm."""

    model = ShortLink

    def owner_statistics(self, owner_id: Any) -> dict[str, Any]:
        """Tổng hợp toàn bộ link sống của một owner và chỉ nạp nhóm top để vẽ biểu đồ.

        Args:
            owner_id: ID tài khoản hiện tại đã được service cố định.

        Returns:
            Tổng link, tổng click và tối đa năm link kèm owner; luôn đúng hai truy vấn, không tải hết link.
        """
        queryset = self.get_queryset().filter(owner_id=owner_id)
        totals = queryset.aggregate(total=Count("pk"), total_clicks=Sum("clicks_count", default=0))
        return {
            **totals,
            "top_links": list(
                queryset.order_by("-clicks_count", "-created_at", "-pk")[:_DASHBOARD_TOP_LIMIT]
            ),
        }

    def indexable_queryset(self) -> QuerySet[ShortLink]:
        """Chọn link được phép xuất trong sitemap công khai.

        Returns:
            QuerySet sống, hoạt động, chưa hết hạn và không bảo vệ mật khẩu.
        """
        return (
            self.get_queryset()
            .filter(status=ShortLink.Status.ACTIVE, password_hash="")
            .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=timezone.now()))
        )

    def sitemap_count(self) -> int:
        """Đếm link có thể lập chỉ mục.

        Returns:
            Tổng số link thỏa indexable_queryset tại thời điểm truy vấn.
        """
        return self.indexable_queryset().count()

    def sitemap_rows(self, offset: int, limit: int) -> list[dict[str, Any]]:
        """Đọc một phần sitemap với thứ tự ổn định.

        Args:
            offset: Vị trí bắt đầu do caller đã kiểm giới hạn.
            limit: Số dòng tối đa của phần sitemap.

        Returns:
            Các dict slug/updated_at/expires_at, chỉ gồm link được phép lập chỉ mục.
        """
        return [
            dict(row)
            for row in (
                self.indexable_queryset()
                .order_by("pk")
                .values("slug", "updated_at", "expires_at")[offset : offset + limit]
            )
        ]

    def get_queryset(self) -> QuerySet[ShortLink]:
        """Chọn link chưa xóa và nạp chủ sở hữu cùng truy vấn.

        Returns:
            QuerySet sống với select_related owner cho serializer danh sách và thống kê.
        """
        return super().get_queryset().select_related("owner")

    def find_by_slug(self, slug: str) -> ShortLink | None:
        """Tìm link sống bằng slug không phân biệt hoa/thường.

        Args:
            slug: Slug đã chuẩn hóa ở service.

        Returns:
            Link đầu tiên khớp hoặc None.
        """
        return self.get_queryset().filter(slug__iexact=slug).first()

    def existing_slugs_ci(self, slugs: list[str]) -> set[str]:
        """Tìm các slug ứng viên đã có bằng một truy vấn, kể cả bản xóa mềm.

        Args:
            slugs: Danh sách slug đã chuẩn hóa; danh sách rỗng không truy vấn DB.

        Returns:
            Tập slug chữ thường đang tồn tại trong DB.
        """
        lowered = [slug.lower() for slug in slugs if slug]
        if not lowered:
            return set()
        rows = (
            self.get_queryset_with_deleted()
            .annotate(slug_lower=Lower("slug"))
            .filter(slug_lower__in=lowered)
            .values_list("slug_lower", flat=True)
        )
        return {str(row) for row in rows}

    def record_access(self, link_id: Any, is_new_visitor: bool) -> None:
        """Ghi nhận lượt truy cập bằng F() expression, đảm bảo an toàn tranh chấp (concurrency).

        Args:
            link_id: ID liên kết rút gọn.
            is_new_visitor: True nếu là người truy cập mới (tăng visitors_count).
        """
        updates: dict[str, Any] = {
            "clicks_count": F("clicks_count") + 1,
            "last_accessed_at": timezone.now(),
        }
        if is_new_visitor:
            updates["visitors_count"] = F("visitors_count") + 1
        self.model.objects.filter(pk=link_id).update(**updates)
