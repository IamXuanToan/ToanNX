"""Thay loại chứng từ và xóa loại cũ trong một transaction."""

from typing import Any

from django.db import transaction

from app.core.constants.defaults import LOOKUP_REPLACEMENT_LIMIT
from app.core.exceptions.authorization_error import AuthorizationError
from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.validation_error import ValidationError
from app.finance.permissions.invoice_permission import InvoicePermission
from app.finance.repositories.invoice_type_repository import InvoiceTypeRepository
from app.finance.services.invoice_service import InvoiceService
from app.finance.services.invoice_type_service import InvoiceTypeService


class InvoiceTypeReplacementService:
    """Tái dùng InvoiceService để đồng bộ enum nền và kiểm chứng từ trùng."""

    def __init__(self) -> None:
        """Khai báo phụ thuộc, tránh vòng lặp service loại ↔ service hóa đơn."""
        self.invoice_type_service = InvoiceTypeService()
        self.invoice_service = InvoiceService()
        self.repository = InvoiceTypeRepository()

    @transaction.atomic
    def replace(self, actor: Any, pk: Any, replacement_id: Any) -> int:
        """Chuyển tham chiếu và xóa mềm loại nguồn, không vượt quyền sửa từng hóa đơn.

        Args:
            actor: Người thao tác, phải có quyền danh mục và hóa đơn bị tác động.
            pk: UUID loại nguồn cần xóa sau thay thế.
            replacement_id: UUID loại đích đang bật trong danh mục dùng chung.

        Returns:
            Số hóa đơn còn sống đã chuyển sang loại đích.

        Raises:
            ConflictError: Số hóa đơn vượt ngân sách một transaction.
            AuthorizationError: Thiếu quyền sửa hóa đơn liên quan.
            ValidationError: Loại đích trùng nguồn hoặc đã tắt.
        """
        self.invoice_type_service.get_by_id_for(actor, pk)
        ids = self.repository.reference_ids(pk, LOOKUP_REPLACEMENT_LIMIT + 1)
        if len(ids) > LOOKUP_REPLACEMENT_LIMIT:
            raise ConflictError(
                "Quá nhiều chứng từ cho một lần thay thế; hãy tắt loại để ngừng chọn mới.",
                details={"limit": LOOKUP_REPLACEMENT_LIMIT},
            )
        if ids and not actor.has_perm(InvoicePermission.UPDATE.code):
            raise AuthorizationError(details={"permissions": [InvoicePermission.UPDATE.code]})
        for record_id in ids:
            self.invoice_service.get_for_write(actor, record_id)
        locked = {
            str(key): self.invoice_type_service.get_for_write(actor, key)
            for key in sorted({pk, replacement_id}, key=str)
        }
        current, target = locked[str(pk)], locked[str(replacement_id)]
        if str(pk) == str(replacement_id) or not target.is_active:
            raise ValidationError(
                details={"replacement_id": ["Chọn loại khác đang bật trong danh mục dùng chung."]}
            )
        for record_id in ids:
            self.invoice_service.update(actor, record_id, {"doc_type_ref_id": target.pk})
        self.invoice_type_service.delete(actor, current.pk)
        return len(ids)
