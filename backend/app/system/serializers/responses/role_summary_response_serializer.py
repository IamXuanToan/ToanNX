"""Response GET/POST /iam/users/{user_id}/roles: vai trò rút gọn."""

from rest_framework import serializers

from app.system.models.role import Role


class RoleSummaryResponseSerializer(serializers.ModelSerializer[Role]):
    """Id, mã, tên, trạng thái vai trò."""

    class Meta:
        """Khai báo model Role và các trường biểu diễn dữ liệu."""

        model = Role
        fields = ("id", "code", "name", "is_system", "is_active")
