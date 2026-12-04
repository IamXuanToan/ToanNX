"""Serializer kiểm dữ liệu PATCH /utilities/pages/{id}."""

from typing import Any

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer
from app.utilities.models.page import Page


class PageUpdateValidateSerializer(CoreValidateSerializer):
    """Mọi trường tùy chọn; gửi `content` thì bắt buộc `content_version` đang có."""

    path_id = serializers.UUIDField(required=False, help_text="Đổi đường dẫn giữa (đích phải đang bật).")
    title = serializers.CharField(required=False, max_length=150, help_text="Tiêu đề trang.")
    slug = serializers.CharField(required=False, max_length=64, help_text="Slug mới; URL cũ trả 404.")
    description = serializers.CharField(required=False, allow_blank=True, max_length=1000, help_text="Mô tả.")
    status = serializers.ChoiceField(
        required=False, choices=Page.Status.choices, help_text="DRAFT, PUBLISHED hoặc UNPUBLISHED."
    )
    seo_title = serializers.CharField(
        required=False, allow_blank=True, max_length=160, help_text="Tiêu đề SEO."
    )
    seo_description = serializers.CharField(
        required=False, allow_blank=True, max_length=300, help_text="Mô tả SEO."
    )
    theme = serializers.JSONField(required=False, help_text="Theme.")
    page_type = serializers.ChoiceField(
        required=False, choices=Page.PageType.choices, help_text="Loại trang."
    )
    template_key = serializers.CharField(required=False, max_length=64, help_text="Mã template hệ thống.")
    template_version = serializers.IntegerField(required=False, min_value=1, help_text="Phiên bản template.")
    content_config = serializers.JSONField(required=False, help_text="Dữ liệu nội dung theo template.")
    style_config = serializers.JSONField(required=False, help_text="Cấu hình giao diện và phong cách.")
    responsive_config = serializers.JSONField(required=False, help_text="Cấu hình responsive theo thiết bị.")
    avatar_id = serializers.UUIDField(required=False, allow_null=True, help_text="Ảnh đại diện; null để gỡ.")
    cover_id = serializers.UUIDField(required=False, allow_null=True, help_text="Ảnh bìa; null để gỡ.")
    background_image_id = serializers.UUIDField(
        required=False, allow_null=True, help_text="Ảnh nền toàn trang (công khai); null để gỡ."
    )
    content = serializers.JSONField(required=False, help_text="Tài liệu Tiptap JSON.")
    content_version = serializers.IntegerField(
        required=False, min_value=1, help_text="Phiên bản nội dung đang sửa; lệch → 409."
    )

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        """Bắt buộc `content_version` khi sửa nội dung.

        Args:
            attrs: Các giá trị trường đã qua bước kiểm tra riêng lẻ của serializer.

        Returns:
            Các trường đã kiểm tra ràng buộc liên trường và chuẩn hóa theo contract serializer.

        Raises:
            serializers.ValidationError: Giá trị trường không đáp ứng contract serializer.
        """
        if "content" in attrs and "content_version" not in attrs:
            raise serializers.ValidationError({"content_version": ["Bắt buộc khi sửa nội dung."]})
        return attrs
