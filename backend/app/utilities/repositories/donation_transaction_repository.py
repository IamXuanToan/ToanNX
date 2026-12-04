"""Repository cho tài nguyên Giao dịch quyên góp (DonationTransaction)."""

from datetime import datetime
from typing import Any

from django.db.models import QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.utilities.models.donation_transaction import DonationTransaction


class DonationTransactionRepository(CoreRepository[DonationTransaction]):
    """Truy vấn dữ liệu quyên góp."""

    model = DonationTransaction

    def get_queryset(self) -> QuerySet[DonationTransaction]:
        """Queryset mặc định kèm select_related để chống N+1.

        Returns:
            QuerySet DonationTransaction theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        return super().get_queryset().select_related("page", "owner")

    def find_by_sepay_id(self, sepay_id: str) -> DonationTransaction | None:
        """Tìm giao dịch theo `sepay_id` (gồm cả bản ghi xóa mềm để chặn trùng khóa).

        Args:
            sepay_id: Mã giao dịch SePay dùng để nhận diện và chống nhập trùng.

        Returns:
            Bản ghi DonationTransaction phù hợp điều kiện tra cứu, hoặc None khi không tìm thấy.
        """
        return self.get_queryset_with_deleted().filter(sepay_id=sepay_id).first()

    def list_public_feed_for_page(
        self, page_id: Any, offset: int, limit: int
    ) -> QuerySet[DonationTransaction]:
        """Danh sách giao dịch công khai hợp lệ theo trang Donate.

        Args:
            page_id: Khóa chính trang tùy chỉnh cần đọc dữ liệu.
            offset: Vị trí bắt đầu, tính từ 0 trong danh sách kết quả.
            limit: Số phần tử tối đa cần lấy hoặc xử lý.

        Returns:
            QuerySet DonationTransaction với điều kiện page_id, is_hidden, is_censored; chưa đánh giá cho đến
            khi caller đọc kết quả.
        """
        return self.filter(
            page_id=page_id,
            is_hidden=False,
            is_censored=False,
        ).order_by("-received_at")[offset : offset + limit]

    def list_public_leaderboard_for_page(
        self, page_id: Any, now: datetime, limit: int = 30
    ) -> QuerySet[DonationTransaction]:
        """Bảng vinh danh theo số tiền giảm dần còn hiệu lực.

        Args:
            page_id: Khóa chính trang tùy chỉnh cần đọc dữ liệu.
            now: Mốc thời gian hiện tại dùng để tính hạn và các cửa sổ xử lý.
            limit: Số phần tử tối đa cần lấy hoặc xử lý. Mặc định 30.

        Returns:
            QuerySet DonationTransaction với điều kiện page_id, is_hidden, is_censored, tier__in,
            tier_expires_at__gt; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        return self.filter(
            page_id=page_id,
            is_hidden=False,
            is_censored=False,
            tier__in=[
                DonationTransaction.Tier.BRONZE,
                DonationTransaction.Tier.SILVER,
                DonationTransaction.Tier.GOLD,
                DonationTransaction.Tier.DIAMOND,
            ],
            tier_expires_at__gt=now,
        ).order_by("-amount", "-received_at")[:limit]
