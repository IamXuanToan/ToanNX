"""Validate update danh mục cá nhân."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class WorkspaceOptionUpdateValidateSerializer(CoreValidateSerializer):
    """Tên có thể sửa, ngữ nghĩa được khóa từ lúc tạo."""

    name = serializers.CharField(required=False, max_length=100)
    is_active = serializers.BooleanField(required=False)
    sort_order = serializers.IntegerField(required=False, min_value=0, max_value=9999)
