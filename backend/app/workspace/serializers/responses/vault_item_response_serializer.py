"""Response Mục Két sắt Bí mật (tuyệt đối không trả `secret_encrypted` hay bản rõ)."""

from rest_framework import serializers

from app.workspace.models.vault_item import VaultItem
from app.workspace.serializers.responses.workspace_option_response_serializer import (
    WorkspaceOptionResponseSerializer,
)


class VaultItemResponseSerializer(serializers.ModelSerializer[VaultItem]):
    """Thông tin mục két sắt che toàn bộ bí mật gốc; giải mã chỉ qua `/reveal`."""

    owner_email = serializers.CharField(source="owner.email", read_only=True, help_text="Email chủ sở hữu.")
    owner_name = serializers.CharField(
        source="owner.full_name", read_only=True, default="", help_text="Tên chủ sở hữu."
    )
    owner_username = serializers.CharField(
        source="owner.username",
        read_only=True,
        allow_null=True,
        default="",
        help_text="Tên đăng nhập chủ sở hữu.",
    )
    last_revealed_by_email = serializers.CharField(
        source="last_revealed_by.email",
        read_only=True,
        default=None,
        help_text="Email người mở xem lần cuối.",
    )
    last_revealed_by_name = serializers.CharField(
        source="last_revealed_by.full_name",
        read_only=True,
        default="",
        help_text="Họ tên người mở xem lần cuối.",
    )
    last_revealed_by_username = serializers.CharField(
        source="last_revealed_by.username",
        read_only=True,
        allow_null=True,
        default="",
        help_text="Tên đăng nhập người mở xem lần cuối.",
    )

    category_ref = WorkspaceOptionResponseSerializer(read_only=True, allow_null=True)

    class Meta:
        """Khai báo model VaultItem và các trường biểu diễn dữ liệu."""

        model = VaultItem
        fields = (
            "id",
            "owner_id",
            "owner_email",
            "owner_name",
            "owner_username",
            "title",
            "category",
            "username",
            "secret_last4",
            "url",
            "notes",
            "tags",
            "last_revealed_at",
            "last_revealed_by_id",
            "last_revealed_by_email",
            "last_revealed_by_name",
            "last_revealed_by_username",
            "category_ref",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
