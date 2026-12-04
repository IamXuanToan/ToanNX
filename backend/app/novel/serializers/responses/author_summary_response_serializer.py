"""Serializer thông tin tóm tắt tác giả."""

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from app.novel.models.author import Author
from app.system.serializers.responses.attachment_summary_response_serializer import (
    AttachmentSummaryResponseSerializer,
)


class AuthorSummaryResponseSerializer(serializers.ModelSerializer[Author]):
    """Thông tin tóm tắt của tác giả."""

    avatar = serializers.SerializerMethodField(help_text="Ảnh đại diện tác giả.")

    @extend_schema_field(AttachmentSummaryResponseSerializer(allow_null=True))
    def get_avatar(self, obj: Author) -> dict[str, object] | None:
        """Biểu diễn ảnh đại diện còn tồn tại bằng serializer tóm tắt file.

        Args:
            obj: Bản ghi cần chuyển sang biểu diễn phản hồi.

        Returns:
            Dữ liệu file qua AttachmentSummaryResponseSerializer, hoặc None khi ảnh thiếu hay đã xóa mềm.
        """
        if obj.avatar is None or obj.avatar.deleted_at is not None:
            return None
        return dict(AttachmentSummaryResponseSerializer(obj.avatar, context=self.context).data)

    class Meta:
        """Khai báo model Author và các trường biểu diễn dữ liệu."""

        model = Author
        fields: tuple[str, ...] = ("id", "name", "slug", "bio", "avatar")
