"""Kiểm thử service khởi tạo vai trò mẫu: `ADMIN` và quản lý/chỉ xem/thành viên cho mỗi module."""

import pytest

from app.core.registry.module_registry import module_registry
from app.system.models.permission import Permission
from app.system.models.role import Role, RoleAutoGrant
from app.system.services.role_seed_service import RoleSeedService

pytestmark = pytest.mark.django_db


def _module_codes() -> list[str]:
    """Đọc mã module có quyền để tính danh sách vai trò được seed.

    Returns:
        Danh sách mã module theo thứ tự registry, mỗi module sinh ba vai trò.
    """
    return [module.code for module in module_registry.all() if module.permissions]


def _codes(role: Role) -> set[str]:
    """Đọc tập mã quyền đang gán để so sánh với khai báo vai trò mẫu.

    Args:
        role: Vai trò được kiểm sau seed hoặc migrate.

    Returns:
        Tập mã quyền trong quan hệ role_permissions của vai trò.
    """
    return set(role.role_permissions.values_list("permission__code", flat=True))


class TestRoleSeedService:
    """Kiểm tra vai trò mẫu dựng theo module registry."""

    def test_predefined_roles_are_admin_plus_three_per_module(self) -> None:
        """Danh sách mẫu chỉ gồm ADMIN và `<MODULE>_MANAGER`/`_VIEWER`/`_MEMBER`, không có vai trò tự đặt."""
        codes = [spec.code for spec in RoleSeedService().predefined_roles()]

        expected = ["ADMIN"]
        for module in _module_codes():
            expected += [f"{module.upper()}_MANAGER", f"{module.upper()}_VIEWER", f"{module.upper()}_MEMBER"]
        assert codes == expected
        assert {"SYSTEM_MANAGER", "SYSTEM_VIEWER", "NOVEL_MANAGER", "UTILITIES_VIEWER"} <= set(codes)

    def test_migrate_creates_only_admin(self) -> None:
        """Sau migrate (post_migrate) chỉ có vai trò hệ thống ADMIN, đủ mọi quyền đang hoạt động."""
        admin = Role.objects.alive().get(code="ADMIN")

        assert admin.is_system is True
        assert admin.auto_grant == RoleAutoGrant.ALL
        assert _codes(admin) == set(Permission.objects.filter(is_active=True).values_list("code", flat=True))
        assert not Role.objects.alive().filter(code__endswith="_MANAGER").exists()

    def test_seed_creates_module_roles_with_module_permissions(self) -> None:
        """`seed()` tạo vai trò theo module.

        Quản lý có mọi quyền, chỉ xem có quyền `read`, thành viên theo `member_permissions`.
        """
        result = RoleSeedService().seed()

        assert result["roles_created"] == 3 * len(_module_codes())
        for module in _module_codes():
            module_codes = set(
                Permission.objects.filter(is_active=True, code__startswith=f"{module}.").values_list(
                    "code", flat=True
                )
            )
            manager = Role.objects.alive().get(code=f"{module.upper()}_MANAGER")
            viewer = Role.objects.alive().get(code=f"{module.upper()}_VIEWER")

            assert manager.is_system is False and manager.auto_grant == RoleAutoGrant.NONE
            assert _codes(manager) == module_codes
            assert _codes(viewer) == {code for code in module_codes if code.endswith(".read")}
            member = Role.objects.alive().get(code=f"{module.upper()}_MEMBER")
            descriptor = module_registry.get(module)
            assert descriptor is not None
            assert _codes(member) == {p.code for p in descriptor.member_permissions}
            assert not any(code.endswith(".manage_all") for code in _codes(member))

    def test_seed_system_only_keeps_admin_only(self) -> None:
        """`seed(system_only=True)` (chạy sau migrate) không tạo vai trò theo module."""
        result = RoleSeedService().seed(system_only=True)

        assert result["roles_created"] == 0
        assert list(Role.objects.alive().values_list("code", flat=True)) == ["ADMIN"]

    def test_seed_restores_changed_fields(self) -> None:
        """Vai trò mẫu bị sửa tên được đưa về đúng khai báo khi chạy lại."""
        service = RoleSeedService()
        service.seed()
        Role.objects.filter(code="SYSTEM_VIEWER").update(name="Đổi tên")

        result = service.seed()

        assert result["roles_updated"] == 1
        assert Role.objects.get(code="SYSTEM_VIEWER").name == "Xem System"

    def test_seed_is_idempotent(self) -> None:
        """Chạy lần hai không tạo, không sửa và không gán thêm gì."""
        service = RoleSeedService()
        service.seed()

        result = service.seed()

        assert result == {"roles_created": 0, "roles_updated": 0, "permissions_granted": 0}
