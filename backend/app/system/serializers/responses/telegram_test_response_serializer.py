"""Response gửi thử giữ nguyên contract chat."""

from rest_framework import serializers

from app.system.serializers.responses.telegram_chat_response_serializer import TelegramChatResponseSerializer


class TelegramTestResponseSerializer(TelegramChatResponseSerializer):
    """Hai trường bổ sung chỉ có khi gửi thử."""

    delivery_id = serializers.UUIDField(required=False)
    delivery_status = serializers.CharField(required=False)

    class Meta:
        """Khai báo model TelegramChatResponseSerializer.Meta.model và các trường biểu diễn dữ liệu."""

        model = TelegramChatResponseSerializer.Meta.model
        fields = (*TelegramChatResponseSerializer.Meta.fields, "delivery_id", "delivery_status")
        read_only_fields = fields
