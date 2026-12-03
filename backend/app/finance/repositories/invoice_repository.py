"""Lớp truy cập dữ liệu cho Invoice."""

from typing import Any

from django.db.models import Prefetch, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.finance.models.income import Income
from app.finance.models.invoice import Invoice
from app.system.models.attachment import Attachment


class InvoiceRepository(CoreRepository[Invoice]):
    """Truy cập dữ liệu Invoice."""

    model = Invoice

    def get_queryset(self) -> QuerySet[Invoice]:
        """Tải hóa đơn cùng quan hệ, loại giao dịch đã xóa khỏi prefetch.

        Returns:
            Queryset có select_related và hai prefetch, không phát sinh query tại đây.
        """
        attachments: QuerySet[Attachment] = Attachment.objects.select_related("created_by", "folder")
        return (
            super()
            .get_queryset()
            .select_related("owner", "platform", "currency", "doc_type_ref")
            .prefetch_related(
                Prefetch("attachments", queryset=attachments),
                Prefetch(
                    "incomes",
                    queryset=Income.objects.filter(deleted_at__isnull=True).select_related("currency"),
                ),
            )
        )

    def set_attachments(self, invoice: Invoice, attachments: list[Any]) -> None:
        """Thay toàn bộ liên kết tệp, không xóa nội dung tệp khỏi storage.

        Args:
            invoice: Hóa đơn đích được service kiểm quyền.
            attachments: Các tệp đã được service kiểm quyền và bảo đảm riêng tư.
        """
        invoice.attachments.set(attachments)

    def set_incomes(self, invoice: Invoice, incomes: list[Any]) -> None:
        """Thay toàn bộ liên kết giao dịch của hóa đơn.

        Args:
            invoice: Hóa đơn đích.
            incomes: Giao dịch đã được service kiểm chủ sở hữu.
        """
        invoice.incomes.set(incomes)

    def list_incomes(self, invoice: Invoice) -> list[Income]:
        """Lấy giao dịch chưa xóa, dùng lại cache prefetch để tránh query cho từng hóa đơn.

        Args:
            invoice: Hóa đơn được tải qua repository hoặc đối tượng vừa ghi.

        Returns:
            Giao dịch liên kết còn hiệu lực; chỉ query khi quan hệ chưa được prefetch.
        """
        return [income for income in invoice.incomes.all() if income.deleted_at is None]

    def exists_number(
        self, owner_id: Any, doc_type: str, issuer: str, number: str, exclude_id: Any = None
    ) -> bool:
        """Kiểm số chứng từ trùng trong cùng chủ, loại và bên phát hành.

        Args:
            owner_id: UUID chủ hóa đơn.
            doc_type: Mã loại chứng từ.
            issuer: Bên phát hành, so sánh không phân biệt hoa thường.
            number: Số chứng từ, so sánh không phân biệt hoa thường.
            exclude_id: UUID hóa đơn bỏ qua khi sửa; None khi tạo.

        Returns:
            True nếu có hóa đơn chưa xóa trùng các điều kiện trên.
        """
        queryset = self.get_queryset().filter(
            owner_id=owner_id, doc_type=doc_type, issuer__iexact=issuer, number__iexact=number
        )
        if exclude_id is not None:
            queryset = queryset.exclude(pk=exclude_id)
        return queryset.exists()
