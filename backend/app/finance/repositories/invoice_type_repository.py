"""Repository loại hóa đơn."""

from typing import Any

from app.core.repositories.core_repository import CoreRepository
from app.finance.models.invoice import Invoice
from app.finance.models.invoice_type import InvoiceType


class InvoiceTypeRepository(CoreRepository[InvoiceType]):
    """Truy cập danh mục chưa xóa mềm."""

    model = InvoiceType

    def reference_ids(self, pk: Any, limit: int = 1001) -> list[Any]:
        """Chứng từ còn sống dùng loại, có giới hạn theo ngân sách một request."""
        return list(
            Invoice.objects.filter(deleted_at__isnull=True, doc_type_ref_id=pk)
            .order_by("pk")
            .values_list("pk", flat=True)[:limit]
        )

    def reference_count(self, pk: Any) -> int:
        """Số tài nguyên còn sống đang tham chiếu."""
        return Invoice.objects.filter(deleted_at__isnull=True, doc_type_ref_id=pk).count()
