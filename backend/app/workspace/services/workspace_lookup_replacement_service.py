"""Thay thế danh mục qua service tài nguyên, không bỏ qua quyền hoặc tính lại nghiệp vụ."""

from typing import Any

from django.db import transaction

from app.core.constants.defaults import LOOKUP_REPLACEMENT_LIMIT
from app.core.exceptions.authorization_error import AuthorizationError
from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.validation_error import ValidationError
from app.workspace.permissions.asset_permission import AssetPermission
from app.workspace.permissions.subscription_permission import SubscriptionPermission
from app.workspace.permissions.vault_item_permission import VaultItemPermission
from app.workspace.repositories.subscription_provider_repository import SubscriptionProviderRepository
from app.workspace.repositories.workspace_option_repository import WorkspaceOptionRepository
from app.workspace.services.asset_service import AssetService
from app.workspace.services.subscription_provider_service import SubscriptionProviderService
from app.workspace.services.subscription_service import SubscriptionService
from app.workspace.services.vault_item_service import VaultItemService
from app.workspace.services.workspace_option_service import WorkspaceOptionService


class WorkspaceLookupReplacementService:
    """Một transaction, khóa tài nguyên trước danh mục để nhất quán với luồng sửa thường."""

    def __init__(self) -> None:
        """Khai báo đầy đủ phụ thuộc; không khởi tạo service trong method."""
        self.option_service = WorkspaceOptionService()
        self.provider_service = SubscriptionProviderService()
        self.asset_service = AssetService()
        self.subscription_service = SubscriptionService()
        self.vault_service = VaultItemService()
        self.option_repository = WorkspaceOptionRepository()
        self.provider_repository = SubscriptionProviderRepository()

    @transaction.atomic
    def replace_option(self, actor: Any, pk: Any, replacement_id: Any) -> int:
        """Thay thế danh mục cùng kind/owner, áp lại quy tắc bảo hành khi cần.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            pk: Khóa chính bản ghi cần xử lý.
            replacement_id: Khóa chính danh mục thay thế các tham chiếu hiện tại.

        Returns:
            Số tham chiếu danh mục cá nhân đã được chuyển sang bản ghi thay thế.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
            AuthorizationError: Lỗi được phát sinh khi điều kiện kiểm tra trong thao tác không đạt.
        """
        self.option_service.get_by_id_for(actor, pk)
        refs = self.option_repository.references(pk, LOOKUP_REPLACEMENT_LIMIT + 1)
        self._check_limit(len(refs))
        services: dict[str, AssetService | SubscriptionService | VaultItemService] = {
            "asset": self.asset_service,
            "subscription": self.subscription_service,
            "vault_item": self.vault_service,
        }
        permissions = {
            "asset": AssetPermission.UPDATE,
            "subscription": SubscriptionPermission.UPDATE,
            "vault_item": VaultItemPermission.UPDATE,
        }
        for resource, _field, record_id in refs:
            if not actor.has_perm(permissions[resource].code):
                raise AuthorizationError(details={"permissions": [permissions[resource].code]})
            services[resource].get_for_write(actor, record_id)
        locked = {
            str(key): self.option_service.get_for_write(actor, key)
            for key in sorted({pk, replacement_id}, key=str)
        }
        current, target = locked[str(pk)], locked[str(replacement_id)]
        if str(pk) == str(replacement_id) or current.kind != target.kind or not target.is_active:
            raise ValidationError(
                details={"replacement_id": ["Chọn danh mục khác đang bật, cùng nhóm và chủ sở hữu."]}
            )
        for resource, field, record_id in refs:
            services[resource].update(actor, record_id, {f"{field}_ref_id": target.pk})
        self.option_service.delete(actor, current.pk)
        return len(refs)

    @transaction.atomic
    def replace_provider(self, actor: Any, pk: Any, replacement_id: Any) -> int:
        """Thay nhà cung cấp, giữ URL quản lý đã nhập của từng dịch vụ.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            pk: Khóa chính bản ghi cần xử lý.
            replacement_id: Khóa chính danh mục thay thế các tham chiếu hiện tại.

        Returns:
            Số gói định kỳ đã chuyển sang nhà cung cấp thay thế.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
            AuthorizationError: Lỗi được phát sinh khi điều kiện kiểm tra trong thao tác không đạt.
        """
        self.provider_service.get_by_id_for(actor, pk)
        ids = self.provider_repository.reference_ids(pk, LOOKUP_REPLACEMENT_LIMIT + 1)
        self._check_limit(len(ids))
        if ids and not actor.has_perm(SubscriptionPermission.UPDATE.code):
            raise AuthorizationError(details={"permissions": [SubscriptionPermission.UPDATE.code]})
        for record_id in ids:
            self.subscription_service.get_for_write(actor, record_id)
        locked = {
            str(key): self.provider_service.get_for_write(actor, key)
            for key in sorted({pk, replacement_id}, key=str)
        }
        current, target = locked[str(pk)], locked[str(replacement_id)]
        if str(pk) == str(replacement_id) or not target.is_active:
            raise ValidationError(
                details={"replacement_id": ["Chọn nhà cung cấp khác đang bật của cùng chủ sở hữu."]}
            )
        for record_id in ids:
            self.subscription_service.update(actor, record_id, {"provider_ref_id": target.pk})
        self.provider_service.delete(actor, current.pk)
        return len(ids)

    def _check_limit(self, count: int) -> None:
        """Từ chối thay thế danh mục khi số tham chiếu vượt giới hạn xử lý.

        Args:
            count: Số phần tử hoặc tham chiếu cần đối chiếu với giới hạn.

        Raises:
            ConflictError: Quá nhiều tham chiếu cho một lần thay thế; có thể tắt danh mục để ngừng chọn mới.
        """
        if count > LOOKUP_REPLACEMENT_LIMIT:
            raise ConflictError(
                "Quá nhiều tham chiếu cho một lần thay thế; có thể tắt danh mục để ngừng chọn mới.",
                details={"limit": LOOKUP_REPLACEMENT_LIMIT},
            )
