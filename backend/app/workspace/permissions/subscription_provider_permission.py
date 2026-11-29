"""Quyền CRUD nhà cung cấp."""

from app.core.registry.permission_catalog import PermissionCatalog
from app.core.registry.permission_definition import PermissionDefinition


class SubscriptionProviderPermission(PermissionCatalog):
    """Mỗi action kiểm riêng; manage_all không tự cấp quyền ghi."""

    READ = PermissionDefinition(
        code="workspace.subscription_provider.read",
        name="Xem nhà cung cấp",
        description="Xem nhà cung cấp trong phạm vi được phép.",
    )
    CREATE = PermissionDefinition(
        code="workspace.subscription_provider.create",
        name="Thêm nhà cung cấp",
        description="Thêm nhà cung cấp trong phạm vi được phép.",
    )
    UPDATE = PermissionDefinition(
        code="workspace.subscription_provider.update",
        name="Sửa nhà cung cấp",
        description="Sửa nhà cung cấp trong phạm vi được phép.",
    )
    DELETE = PermissionDefinition(
        code="workspace.subscription_provider.delete",
        name="Xóa nhà cung cấp",
        description="Xóa nhà cung cấp trong phạm vi được phép.",
    )
    MANAGE_ALL = PermissionDefinition(
        code="workspace.subscription_provider.manage_all",
        name="Quản lý mọi nhà cung cấp",
        description="Quản lý mọi nhà cung cấp trong phạm vi được phép.",
    )

    MEMBER = (READ, CREATE, UPDATE, DELETE)
