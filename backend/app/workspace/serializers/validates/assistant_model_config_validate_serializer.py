"""Đầu vào quản trị routing model, không chấp nhận metadata provider từ client."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class AssistantModelConfigValidateSerializer(CoreValidateSerializer):
    """Chuỗi model chính và tối đa mười dự phòng, đúng thứ tự Admin chọn."""

    primary_model = serializers.CharField(max_length=120)
    fallback_models = serializers.ListField(child=serializers.CharField(max_length=120), max_length=10)
    free_only = serializers.BooleanField()
    timeout_seconds = serializers.FloatField(min_value=1, max_value=90, required=False, default=90)
