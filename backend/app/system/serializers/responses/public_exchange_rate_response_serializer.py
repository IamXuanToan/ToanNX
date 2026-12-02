"""Serializer response bảng tỷ giá công khai Vietcombank."""

from rest_framework import serializers

from app.system.serializers.responses.public_exchange_rate_item_serializer import (
    PublicExchangeRateItemSerializer,
)


class PublicExchangeRateResponseSerializer(serializers.Serializer):
    """Dữ liệu bảng tỷ giá tham khảo từ Vietcombank."""

    date = serializers.CharField(help_text="Ngày áp dụng bảng tỷ giá (YYYY-MM-DD).")
    updated_at = serializers.CharField(
        allow_null=True, required=False, help_text="Thời điểm cập nhật từ nguồn."
    )
    provider = serializers.CharField(help_text="Tên nguồn dữ liệu chính thống.")
    stale = serializers.BooleanField(help_text="True nếu tạm thời không lấy được dữ liệu mới.")
    items = PublicExchangeRateItemSerializer(many=True, help_text="Danh sách ngoại tệ.")
