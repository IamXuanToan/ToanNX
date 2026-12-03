"""Kiểm tra chế độ truy cập nội dung hoặc chỉ dò quyền mở tệp."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class AttachmentContentQueryValidateSerializer(CoreValidateSerializer):
    """Hai chế độ GET dùng chung ranh giới quyền của endpoint nội dung."""

    stream = serializers.BooleanField(required=False, default=False, help_text="Đọc bytes qua backend.")
    check_access = serializers.BooleanField(
        required=False, default=False, help_text="Chỉ kiểm quyền, trả 204 và không truy cập storage."
    )
