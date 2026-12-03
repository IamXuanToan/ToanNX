"""Repository Dịch vụ & Gói đăng ký định kỳ."""

from datetime import date
from decimal import Decimal
from typing import Any

from django.db.models import QuerySet, Sum, Value
from django.db.models.functions import Coalesce

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.subscription import Subscription


class SubscriptionRepository(CoreRepository[Subscription]):
    """Truy xuất gói dịch vụ định kỳ."""

    model = Subscription

    def get_queryset(self) -> QuerySet[Subscription]:
        """Nạp trước owner và tiền tệ.

        Returns:
            QuerySet Subscription theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        return (
            super()
            .get_queryset()
            .select_related("owner", "currency", "provider_ref", "category_ref", "payment_method_ref")
        )

    def list_upcoming_for_owner(
        self, owner_id: Any, start_date: date, end_date: date, *, limit: int | None = None
    ) -> tuple[list[Subscription], int]:
        """Danh sách dịch vụ active sắp tới hạn gia hạn của một owner.

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.
            start_date: Ngày đầu của khoảng cần xử lý.
            end_date: Ngày cuối của khoảng cần xử lý.
            limit: Số phần tử tối đa cần lấy hoặc xử lý. Mặc định None.

        Returns:
            Tuple theo thứ tự (items, total).
        """
        qs = (
            self.get_queryset()
            .filter(owner_id=owner_id, is_active=True, renew_date__gte=start_date, renew_date__lte=end_date)
            .order_by("renew_date")
        )
        total = qs.count()
        items = list(qs[:limit]) if limit is not None else list(qs)
        return items, total

    def list_all_active_upcoming(
        self, end_date: date, *, start_date: date | None = None
    ) -> list[Subscription]:
        """Tất cả gói active có mốc gia hạn đến hết `end_date` (tùy chọn `start_date` cho cron W4).

        Args:
            end_date: Ngày cuối của khoảng cần xử lý.
            start_date: Ngày đầu của khoảng cần xử lý. Mặc định None.

        Returns:
            Các dịch vụ đang bật có renew_date đến end_date, từ start_date nếu có, theo ngày gia hạn tăng dần.
        """
        qs = self.get_queryset().filter(is_active=True, renew_date__lte=end_date)
        if start_date is not None:
            qs = qs.filter(renew_date__gte=start_date)
        return list(qs.order_by("renew_date"))

    def sum_projected_vnd(self, owner_id: Any, start_date: date, end_date: date) -> Decimal:
        """Dự kiến tiền gia hạn trong khoảng ngày.

        Args:
            owner_id: Khóa chính chủ sở hữu dùng để giới hạn dữ liệu.
            start_date: Ngày đầu của khoảng cần xử lý.
            end_date: Ngày cuối của khoảng cần xử lý.

        Returns:
            Tổng số tiền dự kiến của gói định kỳ quy về VNĐ trong tập dữ liệu được chọn.
        """
        agg = (
            super()
            .get_queryset()
            .filter(owner_id=owner_id, is_active=True, renew_date__gte=start_date, renew_date__lte=end_date)
            .aggregate(total=Coalesce(Sum("amount_vnd"), Value(Decimal("0"))))
        )
        return Decimal(agg["total"])
