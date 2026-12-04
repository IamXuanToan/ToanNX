"""Response chi tiết trang cho editor."""

from typing import Any

from rest_framework import serializers

from app.system.serializers.responses.attachment_summary_response_serializer import (
    AttachmentSummaryResponseSerializer,
)
from app.utilities.serializers.responses.page_list_response_serializer import (
    PageListResponseSerializer,
)


class PageDetailResponseSerializer(PageListResponseSerializer):
    """Mọi trường soạn được; `content` đã dựng URL ảnh/link rút gọn (service gắn `editor_content`)."""

    avatar = AttachmentSummaryResponseSerializer(allow_null=True, help_text="Ảnh đại diện.")
    cover = AttachmentSummaryResponseSerializer(allow_null=True, help_text="Ảnh bìa.")
    background_image = AttachmentSummaryResponseSerializer(allow_null=True, help_text="Ảnh nền trang.")
    content = serializers.SerializerMethodField(help_text="Tài liệu Tiptap JSON cho editor.")

    class Meta(PageListResponseSerializer.Meta):
        """Thêm field editor vào contract danh sách, toàn bộ response chỉ đọc."""

        fields = (
            *PageListResponseSerializer.Meta.fields,
            "description",
            "seo_title",
            "seo_description",
            "theme",
            "page_type",
            "template_key",
            "template_version",
            "content_config",
            "style_config",
            "responsive_config",
            "avatar",
            "cover",
            "background_image",
            "content",
            "content_version",
        )
        read_only_fields = fields

    def get_content(self, obj: Any) -> dict[str, Any]:
        """Lấy nội dung service đã dựng sẵn mà không truy vấn DB.

        Args:
            obj: Page có editor_content được service gắn khi dựng URL ảnh/link.

        Returns:
            Bản sao dict nội dung editor, rỗng khi chưa có tài liệu.
        """
        return dict(getattr(obj, "editor_content", None) or obj.content or {})
