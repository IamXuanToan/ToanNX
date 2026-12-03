"""Đồng bộ FK danh mục và field legacy trên mọi đường ghi tài nguyên."""

from typing import Any

from app.core.exceptions.validation_error import ValidationError
from app.workspace.models.subscription_provider import SubscriptionProvider
from app.workspace.models.workspace_option import WorkspaceOption
from app.workspace.repositories.subscription_provider_repository import SubscriptionProviderRepository
from app.workspace.repositories.workspace_option_repository import WorkspaceOptionRepository


class WorkspaceOptionReferenceService:
    """Giữ tương thích client cũ và khóa danh mục khi gắn để tránh đua với xóa."""

    def __init__(self) -> None:
        """Phụ thuộc repository cùng module, không tự tạo danh mục từ dữ liệu nhập cũ."""
        self.option_repository = WorkspaceOptionRepository()
        self.provider_repository = SubscriptionProviderRepository()

    def apply(self, owner_id: Any, payload: dict[str, Any], current: Any, bindings: dict[str, Any]) -> None:
        """Gắn FK danh mục dùng chung và kiểm snapshot; caller phải nằm trong transaction.

        Args:
            owner_id: Ngữ cảnh tương thích của tài nguyên; không lọc danh mục chung theo owner.
            payload: Dữ liệu mutable đã validate, được thay ID tham chiếu bằng model và snapshot.
            current: Bản ghi cũ khi sửa, None khi tạo để kiểm lựa chọn không còn hoạt động.
            bindings: Map tên field snapshot tới kind, None dùng danh mục nhà cung cấp.

        Raises:
            NotFoundError: Tham chiếu không tồn tại hoặc đã xóa.
            ValidationError: Danh mục sai nhóm, bị tắt khi chọn mới hoặc snapshot không khớp.
        """
        for field, kind in bindings.items():
            source, target = f"{field}_ref_id", f"{field}_ref"
            if source not in payload:
                if current is not None and field in payload and payload[field] != getattr(current, field):
                    payload[target] = None
                continue
            reference_id = payload.pop(source)
            if reference_id is None:
                payload[target] = None
                continue
            repository = self.provider_repository if kind is None else self.option_repository
            reference = repository.get_for_update(reference_id)
            if kind is not None and (not isinstance(reference, WorkspaceOption) or reference.kind != kind):
                raise ValidationError(details={source: ["Danh mục không thuộc nhóm được chọn."]})
            unchanged = current is not None and getattr(current, source) == reference.pk
            if not reference.is_active and not unchanged:
                raise ValidationError(details={source: ["Danh mục đã tắt sử dụng."]})
            legacy = (
                reference.semantic_code
                if isinstance(reference, WorkspaceOption) and reference.semantic_code
                else reference.name
            )
            if field in payload and payload[field] != legacy:
                if not (unchanged and payload[field] == getattr(current, field)):
                    raise ValidationError(details={field: ["Giá trị không khớp danh mục được chọn."]})
            else:
                payload[field] = legacy
            payload[target] = reference
            if (
                isinstance(reference, SubscriptionProvider)
                and not payload.get("manage_url")
                and not getattr(current, "manage_url", "")
            ):
                payload["manage_url"] = reference.default_manage_url
