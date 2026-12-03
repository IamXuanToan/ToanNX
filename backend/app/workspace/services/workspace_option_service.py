"""CRUD danh mục dùng chung với mã nền bất biến và bảo vệ tham chiếu."""

from typing import Any

from django.db import transaction

from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.validation_error import ValidationError
from app.core.services.core_crud_service import CoreCrudService
from app.workspace.constants.option_semantics import OPTION_SEMANTICS
from app.workspace.models.workspace_option import WorkspaceOption
from app.workspace.permissions.workspace_option_permission import WorkspaceOptionPermission
from app.workspace.repositories.workspace_option_repository import WorkspaceOptionRepository


class WorkspaceOptionService(CoreCrudService[WorkspaceOption, WorkspaceOptionRepository]):
    """Chỉ sửa tên/thứ tự/cờ sử dụng, không đổi kind hoặc ý nghĩa nghiệp vụ."""

    repository_class = WorkspaceOptionRepository
    # Danh mục dùng chung; owner chỉ là thông tin nguồn tạo cũ.
    owner_field = None
    manage_all_permission = WorkspaceOptionPermission.MANAGE_ALL.code

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> WorkspaceOption:
        """Tạo danh mục dùng chung với ngữ nghĩa hợp lệ của nhóm.

        Args:
            actor: Người tạo được ghi nhận làm nguồn; không giới hạn quyền dùng theo owner.
            data: Đầu vào đã validate, có kind/name và mã ngữ nghĩa tùy nhóm.

        Returns:
            Danh mục đã lưu trong transaction cùng audit/history của lớp cơ sở.

        Raises:
            ValidationError: Tên hoặc mã ngữ nghĩa không hợp lệ với nhóm danh mục.
        """
        payload = dict(data)
        payload.pop("owner_id", None)
        payload["owner"] = actor
        payload["name"] = self._validate_name(payload["kind"], payload["name"])
        kind = payload["kind"]
        choices = OPTION_SEMANTICS.get(kind)
        code = payload.get("semantic_code", "")
        if choices:
            if not code and "OTHER" in choices.values:
                code = "OTHER"
            if code not in choices.values:
                raise ValidationError(details={"semantic_code": ["Chọn ý nghĩa nghiệp vụ cho danh mục."]})
        elif code:
            raise ValidationError(details={"semantic_code": ["Nhóm danh mục này không có mã nghiệp vụ."]})
        payload["semantic_code"] = code
        return super().create(actor, payload)

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> WorkspaceOption:
        """Cập nhật danh mục, giữ nguyên nhóm và ngữ nghĩa sau tạo.

        Args:
            actor: Người thao tác được lớp cơ sở kiểm quyền cập nhật.
            pk: UUID danh mục dùng chung cần sửa, có thể do người khác tạo.
            data: Field cần sửa; kind/semantic_code nếu có phải khớp giá trị cũ.

        Returns:
            Danh mục sau cập nhật và ghi lịch sử trong cùng transaction.

        Raises:
            ValidationError: Tên không hợp lệ hoặc caller cố đổi nhóm/ngữ nghĩa.
        """
        current = self.get_for_write(actor, pk)
        if "name" in data:
            data = {**data, "name": self._validate_name(current.kind, data["name"])}
        for field in ("kind", "semantic_code"):
            if field in data and data[field] != getattr(current, field):
                raise ValidationError(details={field: ["Trường này không đổi sau khi tạo."]})
        return super().update(actor, pk, data)

    def _validate_name(self, kind: str, name: str) -> str:
        """Chuẩn hóa tên và áp giới hạn riêng của nhãn sản phẩm công khai.

        Args:
            kind: Nhóm danh mục xác định giới hạn tên.
            name: Tên người dùng nhập trước khi loại khoảng trắng hai đầu.

        Returns:
            Tên không trống đã trim, tối đa 40 ký tự với PAGE_BADGE.

        Raises:
            ValidationError: Tên trống hoặc nhãn sản phẩm dài hơn 40 ký tự.
        """
        name = name.strip()
        if not name:
            raise ValidationError(details={"name": ["Tên không được trống."]})
        if kind == WorkspaceOption.Kind.PAGE_BADGE and len(name) > 40:
            raise ValidationError(details={"name": ["Nhãn sản phẩm tối đa 40 ký tự."]})
        return name

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Xóa mềm danh mục khi không còn tham chiếu cần bảo vệ.

        Args:
            actor: Người thao tác được lớp cơ sở kiểm quyền xóa.
            pk: UUID danh mục dùng chung, không giới hạn người tạo.

        Raises:
            ConflictError: Tài nguyên còn sống tham chiếu danh mục, cần thay thế hoặc tắt.
        """
        current = self.get_for_write(actor, pk)
        count = (
            0
            if current.kind == WorkspaceOption.Kind.PAGE_BADGE
            else self.repository.reference_count(current.pk)
        )
        if count:
            raise ConflictError(
                "Danh mục đang được sử dụng. Hãy thay thế hoặc tắt sử dụng.", details={"references": count}
            )
        super().delete(actor, pk)
