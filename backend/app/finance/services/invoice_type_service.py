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
        """Ngăn caller nội bộ ghi mã loại ngoài contract."""
        if data.get("semantic_code", Invoice.DocType.OTHER) not in Invoice.DocType.values:
            raise ValidationError(details={"semantic_code": ["Loại chứng từ không hợp lệ."]})
        payload = {"semantic_code": Invoice.DocType.OTHER, **data}
        payload.pop("owner_id", None)
        payload["owner"] = actor
        return super().create(actor, payload)

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> InvoiceType:
        """Không đổi ngữ nghĩa của chứng từ đã gắn loại này."""
        current = self.get_for_write(actor, pk)
        if "semantic_code" in data and data["semantic_code"] != current.semantic_code:
            raise ValidationError(details={"semantic_code": ["Không đổi ý nghĩa sau tạo."]})
        return super().update(actor, pk, data)

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Chặn xóa loại đang gắn chứng từ."""
        current = self.get_for_write(actor, pk)
        count = self.repository.reference_count(current.pk)
        if count:
            raise ConflictError(
                "Loại hóa đơn đang được sử dụng. Hãy thay thế hoặc tắt sử dụng.",
                details={"references": count},
            )
        super().delete(actor, pk)
