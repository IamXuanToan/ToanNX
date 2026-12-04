"""Serializer cho một dòng tỷ giá công khai từ Vietcombank."""

from rest_framework import serializers


class PublicExchangeRateItemSerializer(serializers.Serializer):
    """Thông tin tỷ giá một ngoại tệ so với VND."""

    code = serializers.CharField(help_text="Mã ngoại tệ (ISO 4217, ví dụ USD, EUR).")
    name = serializers.CharField(help_text="Tên ngoại tệ từ nguồn Vietcombank.")
    cash = serializers.CharField(allow_blank=True, help_text="Giá mua tiền mặt (VND).")
    transfer = serializers.CharField(allow_blank=True, help_text="Giá mua chuyển khoản (VND).")
    sell = serializers.CharField(allow_blank=True, help_text="Giá bán ra (VND).")
