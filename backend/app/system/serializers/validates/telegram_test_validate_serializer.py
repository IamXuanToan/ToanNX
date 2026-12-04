"""Dữ liệu gửi thử, cho phép retry an toàn cùng khóa."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class TelegramTestValidateSerializer(CoreValidateSerializer):
    """Không nhận chat Telegram bên ngoài hay nội dung tùy ý."""

    idempotency_key = serializers.UUIDField(required=False)
