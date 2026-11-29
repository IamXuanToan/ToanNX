"""Quyền CRUD danh mục cá nhân."""

from app.core.registry.permission_catalog import PermissionCatalog
from app.core.registry.permission_definition import PermissionDefinition


class WorkspaceOptionPermission(PermissionCatalog):
    """Mỗi action kiểm riêng; manage_all không tự cấp quyền ghi."""

    READ = PermissionDefinition(
        code="workspace.workspace_option.read",
        name="Xem danh mục cá nhân",
        description="Xem danh mục cá nhân trong phạm vi được phép.",
    )
    CREATE = PermissionDefinition(
        code="workspace.workspace_option.create",
        name="Thêm danh mục cá nhân",
        description="Thêm danh mục cá nhân trong phạm vi được phép.",
    )
    UPDATE = PermissionDefinition(
        code="workspace.workspace_option.update",
        name="Sửa danh mục cá nhân",
        description="Sửa danh mục cá nhân trong phạm vi được phép.",
    )
    DELETE = PermissionDefinition(
        code="workspace.workspace_option.delete",
        name="Xóa danh mục cá nhân",
        description="Xóa danh mục cá nhân trong phạm vi được phép.",
    )
    MANAGE_ALL = PermissionDefinition(
        code="workspace.workspace_option.manage_all",
        name="Quản lý mọi danh mục cá nhân",
        description="Quản lý mọi danh mục cá nhân trong phạm vi được phép.",
    )

    MEMBER = (READ, CREATE, UPDATE, DELETE)
