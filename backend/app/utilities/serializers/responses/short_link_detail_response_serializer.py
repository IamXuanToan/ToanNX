"""Response quản lý liên kết rút gọn."""

from django.utils import timezone
from rest_framework import serializers

from app.core.context.user_context import get_current_request
from app.system.utils.frontend_url import get_frontend_origin
from app.utilities.models.short_link import ShortLink


class ShortLinkDetailResponseSerializer(serializers.ModelSerializer[ShortLink]):
    """Dữ liệu quản lý link và trạng thái bảo vệ."""

    short_url = serializers.SerializerMethodField(help_text="URL ngắn tuyệt đối.")
    effective_status = serializers.SerializerMethodField(
        help_text="EXPIRED khi quá expires_at; ngược lại status."
    )
    has_password = serializers.SerializerMethodField(help_text="Link có mật khẩu không.")

    class Meta:
        """Khai báo model ShortLink và các trường biểu diễn dữ liệu."""

        model = ShortLink
        fields = (
            "id",
            "owner_id",
            "name",
            "slug",
            "destination_url",
            "description",
            "auto_redirect_seconds",
            "has_password",
            "status",
            "effective_status",
            "expires_at",
            "clicks_count",
            "visitors_count",
            "last_accessed_at",
            "short_url",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_short_url(self, obj: ShortLink) -> str:
        """Dựng URL công khai trên frontend.

        Args:
            obj: Bản ghi cần chuyển sang biểu diễn phản hồi.

        Returns:
            URL rút gọn tuyệt đối dựng theo origin frontend và slug của link.
        """
        request = get_current_request()
        return f"{get_frontend_origin(request)}/s/{obj.slug}"

    def get_effective_status(self, obj: ShortLink) -> str:
        """Tính hết hạn mà không ghi vào DB.

        Args:
            obj: Bản ghi cần chuyển sang biểu diễn phản hồi.

        Returns:
            Trạng thái hiển thị của link sau khi tính cả điều kiện hết hạn.
        """
        return "EXPIRED" if obj.expires_at is not None and obj.expires_at <= timezone.now() else obj.status

    def get_has_password(self, obj: ShortLink) -> bool:
        """Không bao giờ trả mã băm mật khẩu.

        Args:
            obj: Bản ghi cần chuyển sang biểu diễn phản hồi.

        Returns:
            True khi link có password_hash, không đưa giá trị hash ra phản hồi.
        """
        return bool(obj.password_hash)
