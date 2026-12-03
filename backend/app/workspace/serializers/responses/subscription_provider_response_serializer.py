"""Response nhà cung cấp."""

from rest_framework import serializers

from app.workspace.models.subscription_provider import SubscriptionProvider


class SubscriptionProviderResponseSerializer(serializers.ModelSerializer[SubscriptionProvider]):
    """Thông tin danh mục cá nhân, không chứa dữ liệu nhạy cảm."""

    class Meta:
        """Khai báo model SubscriptionProvider và các trường biểu diễn dữ liệu."""

        model = SubscriptionProvider
        fields = (
            "id",
            "owner_id",
            "name",
            "is_active",
            "sort_order",
            "default_manage_url",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
