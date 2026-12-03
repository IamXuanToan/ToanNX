"""Lớp truy cập dữ liệu cho Income."""

from datetime import date
from typing import Any

from django.db.models import QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.finance.models.income import Income


class IncomeRepository(CoreRepository[Income]):
    """Truy cập dữ liệu Income."""

    model = Income

    def get_queryset(self) -> QuerySet[Income]:
        """Nạp quan hệ cần cho danh sách và serializer thu nhập.

        Returns:
            QuerySet sống với owner/platform/currency/matched_rule và prefetch invoices.
        """
        return (
            super()
            .get_queryset()
            .select_related("owner", "platform", "currency", "matched_rule")
            .prefetch_related("invoices")
        )

    def find_by_sepay_id(self, owner_id: Any, sepay_id: str) -> Income | None:
        """Tìm giao dịch sống theo ID bên cung cấp trong cùng owner.

        Args:
            owner_id: Chủ sở hữu kết nối.
            sepay_id: ID giao dịch SePay.

        Returns:
            Thu nhập khớp hoặc None.
        """
        return self.find_one(owner_id=owner_id, sepay_id=sepay_id)

    def find_by_reference(self, owner_id: Any, reference_code: str, amount: Any, day: date) -> Income | None:
        """Tìm giao dịch cùng mã ngân hàng, số tiền và ngày khi ID SePay thay đổi.

        Args:
            owner_id: Chủ sở hữu cần giới hạn.
            reference_code: Mã tham chiếu ngân hàng không rỗng do caller kiểm.
            amount: VNĐ thực nhận.
            day: Ngày nhận theo Việt Nam.

        Returns:
            Thu nhập sống khớp hoặc None.
        """
        return self.find_one(
            owner_id=owner_id, reference_code=reference_code, amount=amount, received_date=day
        )

    def for_tax_recalculation(self, platform_id: Any) -> QuerySet[Income]:
        """Chọn giao dịch có thể tính lại thuế tự động của nền tảng.

        Args:
            platform_id: ID nền tảng vừa thay đổi mốc thuế.

        Returns:
            QuerySet thu nhập sống, đã có số tiền và không nhập tay thuế.
        """
        return self.get_queryset().filter(
            platform_id=platform_id, is_tax_manual=False, amount_status=Income.AmountStatus.OK
        )
