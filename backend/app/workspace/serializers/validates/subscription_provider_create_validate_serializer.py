"""Validate create nhà cung cấp."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class SubscriptionProviderCreateValidateSerializer(CoreValidateSerializer):
    """Tên có thể sửa, ngữ nghĩa được khóa từ lúc tạo."""

    name = serializers.CharField(max_length=150)
    is_active = serializers.BooleanField(required=False)
    sort_order = serializers.IntegerField(required=False, min_value=0, max_value=9999)
    default_manage_url = serializers.URLField(required=False, allow_blank=True, max_length=2048)

    owner_id = serializers.UUIDField(
        required=False,
        allow_null=True,
        help_text="Đầu vào tương thích cũ; danh mục dùng chung ghi nhận người tạo hiện tại.",
    )
