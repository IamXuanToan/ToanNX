"""Metadata model AI được phép hiển thị trên Admin."""

from typing import Any

from rest_framework import serializers


class AssistantModelResponseSerializer(serializers.Serializer[Any]):
    """Metadata tối thiểu, không trả API key hay payload provider nguyên bản."""

    id = serializers.CharField()
    display_name = serializers.CharField()
    access_tier = serializers.CharField()
    available = serializers.BooleanField()
    unavailable_reason = serializers.CharField(allow_blank=True)
    supports_tools = serializers.BooleanField()
    context_length = serializers.IntegerField(allow_null=True)
