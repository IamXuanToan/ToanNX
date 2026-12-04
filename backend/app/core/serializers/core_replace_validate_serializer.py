"""Đầu vào thay thế một danh mục trước khi xóa."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class CoreReplaceValidateSerializer(CoreValidateSerializer):
    """ID đích; quyền và tương thích ngữ nghĩa do service tài nguyên kiểm tra."""

    replacement_id = serializers.UUIDField(help_text="ID danh mục thay thế.")
