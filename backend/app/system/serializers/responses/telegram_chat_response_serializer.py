"""Response nơi nhận Telegram."""

from rest_framework import serializers

from app.system.models.telegram_chat import TelegramChat


class TelegramChatResponseSerializer(serializers.ModelSerializer[TelegramChat]):
    """Nơi nhận (không trả mã đăng ký sau khi xác minh)."""

    class Meta:
        """Khai báo model TelegramChat và các trường biểu diễn dữ liệu."""

        model = TelegramChat
        fields = (
            "id",
            "chat_id",
            "title",
            "chat_type",
            "status",
            "is_active",
            "group_reply_mode",
            "registration_expires_at",
            "registration_code",
            "registration_kind",
            "last_verified_at",
            "last_error_code",
            "bot_can_send_messages",
            "bot_can_read_all_messages",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
