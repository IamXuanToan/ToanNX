"""Hợp đồng danh mục và cấu hình routing model."""

from typing import Any

from rest_framework import serializers

from app.workspace.serializers.responses.assistant_model_response_serializer import (
    AssistantModelResponseSerializer,
)


class AssistantModelConfigResponseSerializer(serializers.Serializer[Any]):
    """Danh mục đủ model, quyền truy cập và thứ tự dự phòng đã lưu."""

    models = AssistantModelResponseSerializer(many=True)
    synced_at = serializers.DateTimeField(allow_null=True)
    primary_model = serializers.CharField(allow_blank=True)
    fallback_models = serializers.ListField(child=serializers.CharField())
    free_only = serializers.BooleanField()
    timeout_seconds = serializers.FloatField()
