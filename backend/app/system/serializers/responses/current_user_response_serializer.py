"""Serializer phản hồi cho POST /auth/login, POST /auth/refresh, GET /auth/me."""

from typing import Any

from rest_framework import serializers

from app.system.serializers.responses.role_summary_response_serializer import (
    RoleSummaryResponseSerializer,
)
from app.system.serializers.responses.user_detail_response_serializer import (
    UserDetailResponseSerializer,
)


class CurrentUserResponseSerializer(serializers.Serializer[Any]):
    """Serialize `CurrentUserProfile` (service đã dựng sẵn dữ liệu)."""

    user = UserDetailResponseSerializer(help_text="Thông tin người dùng đang đăng nhập.")
    roles = RoleSummaryResponseSerializer(many=True, help_text="Vai trò đang gán cho người dùng.")
    permissions = serializers.ListField(
        child=serializers.CharField(), help_text="Mã quyền hiệu lực (superuser: FE coi là có mọi quyền)."
    )
