"""Trạng thái giao nhận không chứa đích ngoài hay nội dung riêng tư."""

from rest_framework import serializers


class TelegramTestStatusResponseSerializer(serializers.Serializer):
    """Trạng thái outbox."""

    delivery_id = serializers.UUIDField()
    status = serializers.CharField()
    last_error_code = serializers.CharField(allow_blank=True)
