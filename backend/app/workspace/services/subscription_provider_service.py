"""CRUD nhà cung cấp và URL quản lý mặc định."""

from typing import Any

from django.db import transaction

from app.core.exceptions.conflict_error import ConflictError
from app.core.services.core_crud_service import CoreCrudService
from app.core.utils.url import validate_public_url
from app.workspace.models.subscription_provider import SubscriptionProvider
from app.workspace.permissions.subscription_provider_permission import SubscriptionProviderPermission
from app.workspace.repositories.subscription_provider_repository import SubscriptionProviderRepository


class SubscriptionProviderService(CoreCrudService[SubscriptionProvider, SubscriptionProviderRepository]):
    """Danh mục dùng chung theo quyền CRUD, URL gợi ý cho dịch vụ mới."""

    repository_class = SubscriptionProviderRepository
    # Danh mục dùng chung; owner chỉ là thông tin nguồn tạo cũ.
    owner_field = None
    manage_all_permission = SubscriptionProviderPermission.MANAGE_ALL.code

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> SubscriptionProvider:
        """Kiểm URL HTTP/HTTPS trước khi lưu.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Bản ghi SubscriptionProvider sau khi thao tác được lưu thành công.
        """
        payload = dict(data)
        payload.pop("owner_id", None)
        payload["owner"] = actor
        if payload.get("default_manage_url"):
            payload["default_manage_url"] = validate_public_url(payload["default_manage_url"])
        return super().create(actor, payload)

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> SubscriptionProvider:
        """Đổi URL mặc định không sửa ngầm dịch vụ đã tồn tại.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            pk: Khóa chính bản ghi cần xử lý.
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Bản ghi SubscriptionProvider sau khi thao tác được lưu thành công.
        """
        payload = dict(data)
        if payload.get("default_manage_url"):
            payload["default_manage_url"] = validate_public_url(payload["default_manage_url"])
        return super().update(actor, pk, payload)

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Giữ nhà cung cấp còn dịch vụ tham chiếu.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            pk: Khóa chính bản ghi cần xử lý.

        Raises:
            ConflictError: Nhà cung cấp đang được sử dụng. Hãy thay thế hoặc tắt sử dụng.
        """
        current = self.get_for_write(actor, pk)
        count = self.repository.reference_count(current.pk)
        if count:
            raise ConflictError(
                "Nhà cung cấp đang được sử dụng. Hãy thay thế hoặc tắt sử dụng.",
                details={"references": count},
            )
        super().delete(actor, pk)
