"""Repository loại hóa đơn."""

from typing import Any

from app.core.repositories.core_repository import CoreRepository
from app.finance.models.invoice import Invoice
from app.finance.models.invoice_type import InvoiceType


class InvoiceTypeRepository(CoreRepository[InvoiceType]):
    """Truy cập danh mục chưa xóa mềm."""

    model = InvoiceType

    def reference_ids(self, pk: Any, limit: int = 1001) -> list[Any]:
        """Lấy UUID hóa đơn còn sống đang dùng loại, giới hạn chi phí một request.

        Args:
            pk: UUID loại hóa đơn được tham chiếu.
            limit: Số UUID tối đa trả về; mặc định 1001 để phát hiện vượt lô.

        Returns:
            UUID theo thứ tự pk, không chứa hóa đơn xóa mềm.
        """
        return list(
            Invoice.objects.filter(deleted_at__isnull=True, doc_type_ref_id=pk)
            .order_by("pk")
            .values_list("pk", flat=True)[:limit]
        )

    def reference_count(self, pk: Any) -> int:
        """Đếm hóa đơn chưa xóa đang tham chiếu loại.

        Args:
            pk: UUID loại hóa đơn cần kiểm tra.

        Returns:
            Số hóa đơn còn sống dùng loại này.
        """
        return Invoice.objects.filter(deleted_at__isnull=True, doc_type_ref_id=pk).count()
