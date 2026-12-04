"""Bộ lọc trạng thái một lần gửi thử."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class TelegramTestStatusValidateSerializer(CoreValidateSerializer):
    """UUID delivery bắt buộc."""

    delivery_id = serializers.UUIDField()
