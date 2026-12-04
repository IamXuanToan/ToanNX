"""Quyền CRUD loại hóa đơn."""

from app.core.registry.permission_catalog import PermissionCatalog
from app.core.registry.permission_definition import PermissionDefinition


class InvoiceTypePermission(PermissionCatalog):
    """Mỗi action kiểm riêng; manage_all không tự cấp quyền ghi."""

    READ = PermissionDefinition(
        code="finance.invoice_type.read",
        name="Xem loại hóa đơn",
        description="Xem loại hóa đơn trong phạm vi được phép.",
    )
    CREATE = PermissionDefinition(
        code="finance.invoice_type.create",
        name="Thêm loại hóa đơn",
        description="Thêm loại hóa đơn trong phạm vi được phép.",
    )
    UPDATE = PermissionDefinition(
        code="finance.invoice_type.update",
        name="Sửa loại hóa đơn",
        description="Sửa loại hóa đơn trong phạm vi được phép.",
    )
    DELETE = PermissionDefinition(
        code="finance.invoice_type.delete",
        name="Xóa loại hóa đơn",
        description="Xóa loại hóa đơn trong phạm vi được phép.",
    )
    MANAGE_ALL = PermissionDefinition(
        code="finance.invoice_type.manage_all",
        name="Quản lý mọi loại hóa đơn",
        description="Quản lý mọi loại hóa đơn trong phạm vi được phép.",
    )

    MEMBER = (READ, CREATE, UPDATE, DELETE)
