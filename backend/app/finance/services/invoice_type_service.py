"""CRUD loại hóa đơn dùng chung với ngữ nghĩa cố định."""

from typing import Any

from django.db import transaction

from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.validation_error import ValidationError
from app.core.services.core_crud_service import CoreCrudService
from app.finance.models.invoice import Invoice
from app.finance.models.invoice_type import InvoiceType
from app.finance.permissions.invoice_type_permission import InvoiceTypePermission
from app.finance.repositories.invoice_type_repository import InvoiceTypeRepository


class InvoiceTypeService(CoreCrudService[InvoiceType, InvoiceTypeRepository]):
    """Loại tùy chỉnh vẫn ánh xạ sang một trong năm loại chứng từ cũ."""

    repository_class = InvoiceTypeRepository
    # Danh mục dùng chung; owner chỉ là thông tin nguồn tạo cũ.
    owner_field = None
    manage_all_permission = InvoiceTypePermission.MANAGE_ALL.code

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> InvoiceType:
        """Tạo danh mục dùng chung và cố định người tạo/mã ngữ nghĩa hợp lệ.

        Args:
            actor: Người tạo danh mục được ghi nhận ở owner.
            data: Tên, trạng thái, thứ tự và mã ngữ nghĩa tùy chọn.

        Returns:
            Loại hóa đơn đã tạo trong transaction.

        Raises:
            ValidationError: Mã ngữ nghĩa nằm ngoài loại chứng từ cho phép.
        """
        if data.get("semantic_code", Invoice.DocType.OTHER) not in Invoice.DocType.values:
            raise ValidationError(details={"semantic_code": ["Loại chứng từ không hợp lệ."]})
        payload = {"semantic_code": Invoice.DocType.OTHER, **data}
        payload.pop("owner_id", None)
        payload["owner"] = actor
        return super().create(actor, payload)

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> InvoiceType:
        """Sửa loại hóa đơn dùng chung nhưng không thay đổi ngữ nghĩa sau tạo.

        Args:
            actor: Người thao tác có quyền cập nhật danh mục.
            pk: UUID loại hóa đơn cần sửa.
            data: Các field thay đổi đã validate.

        Returns:
            Loại hóa đơn sau cập nhật.

        Raises:
            ValidationError: Yêu cầu đổi mã ngữ nghĩa hiện tại.
        """
        current = self.get_for_write(actor, pk)
        if "semantic_code" in data and data["semantic_code"] != current.semantic_code:
            raise ValidationError(details={"semantic_code": ["Không đổi ý nghĩa sau tạo."]})
        return super().update(actor, pk, data)

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Xóa mềm loại chưa được hóa đơn còn sống tham chiếu.

        Args:
            actor: Người thao tác có quyền xóa danh mục.
            pk: UUID loại hóa đơn cần xóa.

        Raises:
            ConflictError: Còn hóa đơn sử dụng; caller phải thay thế hoặc tắt loại.
        """
        current = self.get_for_write(actor, pk)
        count = self.repository.reference_count(current.pk)
        if count:
            raise ConflictError(
                "Loại hóa đơn đang được sử dụng. Hãy thay thế hoặc tắt sử dụng.",
                details={"references": count},
            )
        super().delete(actor, pk)
