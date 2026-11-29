"""Validate trạng thái hàng loạt của nhà cung cấp."""

from rest_framework import serializers

from app.core.serializers.core_bulk_ids_validate_serializer import CoreBulkIdsValidateSerializer


class SubscriptionProviderBulkUpdateValidateSerializer(CoreBulkIdsValidateSerializer):
    """Đổi cờ sử dụng mà không thay ngữ nghĩa."""

    is_active = serializers.BooleanField()
