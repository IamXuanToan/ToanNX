"""Response chi tiết/danh sách Chủ đề nhắc việc."""

from rest_framework import serializers

from app.workspace.models.reminder_topic import ReminderTopic


class ReminderTopicResponseSerializer(serializers.ModelSerializer[ReminderTopic]):
    """Chi tiết chủ đề dùng chung; owner/is_system là metadata nguồn tạo, không giới hạn truy cập."""

    class Meta:
        """Chỉ xuất dữ liệu đã lưu, mọi field đều chỉ đọc trong response."""

        model = ReminderTopic
        fields = (
            "id",
            "owner_id",
            "code",
            "name",
            "color",
            "sort_order",
            "is_system",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
