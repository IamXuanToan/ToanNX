"""Repository vai trò (đọc + ghi)."""

from typing import Any

from django.db.models import Count, Prefetch, Q, QuerySet, prefetch_related_objects

from app.core.repositories.core_repository import CoreRepository
from app.system.models.role import Role, RoleAutoGrant
from app.system.models.role_permission import RolePermission


class RoleRepository(CoreRepository[Role]):
    """Truy cập dữ liệu vai trò."""

    model = Role
    ordering_fields = frozenset({"code", "name", "created_at"})

    def get_queryset(self) -> QuerySet[Role]:
        """Vai trò chưa xóa mềm, đếm quan hệ và đối tượng liên quan chưa xóa.

        Returns:
            QuerySet kèm số quyền còn gán (kể cả quyền tắt) và số người dùng còn sống.
        """
        return (
            super()
            .get_queryset()
            .annotate(
                permission_count=Count(
                    "role_permissions",
                    filter=Q(
                        role_permissions__deleted_at__isnull=True,
                        role_permissions__permission__deleted_at__isnull=True,
                    ),
                    distinct=True,
                ),
                user_count=Count(
                    "user_roles",
                    filter=Q(user_roles__deleted_at__isnull=True, user_roles__user__deleted_at__isnull=True),
                    distinct=True,
                ),
            )
        )

    def get_detail(self, pk: Any) -> Role:
        """Đọc vai trò một lần rồi nạp sẵn các quyền còn hiệu lực bằng query join.

        Args:
            pk: Id vai trò.

        Returns:
            Vai trò có số đếm và cache quan hệ quyền để serializer không phát sinh N+1.

        Raises:
            NotFoundError: Vai trò đã xóa, không tồn tại hoặc ID sai định dạng.
        """
        role = self.get_by_id(pk)
        prefetch_related_objects(
            [role],
            Prefetch(
                "role_permissions",
                queryset=RolePermission.objects.alive()
                .filter(permission__deleted_at__isnull=True, permission__is_active=True)
                .select_related("permission"),
            ),
        )
        return role

    def list_auto_grant(self) -> list[Role]:
        """Vai trò có chính sách tự cấp quyền (đọc từ cấu hình trong DB).

        Returns:
            Danh sách vai trò.
        """
        return list(Role.objects.alive().exclude(auto_grant=RoleAutoGrant.NONE))

    def list_for_user(self, user_id: Any) -> list[Role]:
        """Vai trò đang gán cho người dùng (chưa xóa mềm), mới tạo trước.

        Args:
            user_id: Id người dùng.

        Returns:
            Danh sách vai trò.
        """
        return list(
            Role.objects.alive()
            .filter(user_roles__user_id=user_id, user_roles__deleted_at__isnull=True)
            .order_by("-created_at", "-pk")
        )
