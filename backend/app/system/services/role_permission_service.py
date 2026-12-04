"""Nghiệp vụ gán/thu hồi quyền cho vai trò. Chỉ cấp được quyền mà người thực hiện đang có."""

from typing import Any

from django.db import transaction

from app.core.exceptions.authorization_error import AuthorizationError
from app.core.exceptions.not_found_error import NotFoundError
from app.system.constants.iam_error_code import IamErrorCode
from app.system.models.role import Role
from app.system.models.role_permission import RolePermission
from app.system.models.user import User
from app.system.repositories.permission_repository import PermissionRepository
from app.system.repositories.role_permission_repository import RolePermissionRepository
from app.system.services.permission_checker import PermissionChecker, permission_checker
from app.system.services.role_service import RoleService


class RolePermissionService:
    """Nghiệp vụ RolePermission."""

    def __init__(
        self,
        repository: RolePermissionRepository | None = None,
        permission_repository: PermissionRepository | None = None,
        role_service: RoleService | None = None,
        checker: PermissionChecker | None = None,
    ) -> None:
        """Khởi tạo service.

        Args:
            repository: Repository gán quyền.
            permission_repository: Repository quyền.
            role_service: Service vai trò (kiểm tra vai trò hệ thống).
            checker: Bộ kiểm tra quyền.
        """
        self.repository = repository or RolePermissionRepository()
        self.permission_repository = permission_repository or PermissionRepository()
        self.role_service = role_service or RoleService()
        self.checker = checker or permission_checker

    @transaction.atomic
    def assign_permission(self, actor: User, role_id: Any, permission_id: Any) -> Role:
        """Gán quyền cho vai trò (idempotent).

        Args:
            actor: Người thực hiện.
            role_id: Id vai trò.
            permission_id: Id quyền.

        Returns:
            Vai trò.

        Raises:
            NotFoundError: Vai trò/quyền không tồn tại, đã xóa hoặc quyền đã tắt.
            AuthorizationError: Vai trò hệ thống được bảo vệ hoặc actor không có quyền cần cấp.
        """
        role = self.role_service.get_editable_role(actor, role_id)
        permission = self.permission_repository.get_by_id(permission_id)
        if not self.checker.has_permission(actor, permission.code):
            raise AuthorizationError(
                "Bạn không thể cấp quyền mà bạn không có.",
                code=IamErrorCode.IAM_PRIVILEGE_ESCALATION,
                details={"permissions": [permission.code]},
            )
        if not self.repository.exists(role=role, permission=permission):
            self.repository.create(actor=actor, role=role, permission=permission)
            role.journal_event("system.permission_assigned", {"permission": permission.code}, actor.pk)
        return role

    @transaction.atomic
    def sync_permissions(self, actor: User, role_id: Any, permission_ids: list[Any]) -> Role:
        """Đưa quyền của vai trò về đúng danh sách trong **một transaction** (số query cố định).

        Cùng luật với `assign_permission`: chỉ cấp được quyền mình có, vai trò hệ thống cần superuser. Lỗi thì
        không thay đổi nào được lưu. Journal ghi sự kiện `system.permissions_changed` với danh sách mã quyền
        trước/sau khi lưu.

        Args:
            actor: Người thực hiện.
            role_id: Id vai trò.
            permission_ids: Toàn bộ id quyền mong muốn.

        Returns:
            Vai trò.

        Raises:
            NotFoundError: Có id quyền không tồn tại hoặc đã tắt.
            AuthorizationError: Cấp quyền mình không có (`IAM_PRIVILEGE_ESCALATION`).
        """
        role = self.role_service.get_editable_role(actor, role_id)
        wanted = {str(pk) for pk in permission_ids}
        current = self.repository.permission_codes(role.pk)
        added_ids, removed_ids = wanted - current.keys(), current.keys() - wanted
        added = list(self.permission_repository.filter(pk__in=list(added_ids))) if added_ids else []
        if len(added) != len(added_ids):
            raise NotFoundError()
        missing = sorted(item.code for item in added if not self.checker.has_permission(actor, item.code))
        if missing:
            raise AuthorizationError(
                "Bạn không thể cấp quyền mà bạn không có.",
                code=IamErrorCode.IAM_PRIVILEGE_ESCALATION,
                details={"permissions": missing},
            )
        if added:
            self.repository.bulk_create(
                (RolePermission(role=role, permission=item) for item in added), actor=actor
            )
        if removed_ids:
            self.repository.remove_many(role.pk, removed_ids)
        if added or removed_ids:
            after = {code for pk, code in current.items() if pk not in removed_ids} | {
                item.code for item in added
            }
            role.journal_event(
                "system.permissions_changed",
                actor_id=actor.pk,
                changes={"permissions": (sorted(current.values()), sorted(after))},
            )
        return role

    @transaction.atomic
    def revoke_permission(self, actor: User, role_id: Any, permission_id: Any) -> None:
        """Thu hồi quyền khỏi vai trò.

        Args:
            actor: Người thực hiện.
            role_id: Id vai trò.
            permission_id: Id quyền.

        Raises:
            NotFoundError: Vai trò không có quyền này.
            AuthorizationError: Actor không được sửa vai trò hệ thống.
        """
        role = self.role_service.get_editable_role(actor, role_id)
        code = self.repository.permission_codes(role.pk).get(str(permission_id))
        if code is None or self.repository.remove(role.pk, permission_id) == 0:
            raise NotFoundError()
        role.journal_event("system.permission_revoked", {"permission": code}, actor.pk)
