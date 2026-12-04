"""Metadata tối thiểu, không trả nội dung hay thông tin chủ sở hữu."""

from rest_framework import serializers


class PublicSeoResponseSerializer(serializers.Serializer):
    """Hợp đồng metadata công khai cho SEO và chia sẻ mạng xã hội."""

    title = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    canonical_url = serializers.URLField()
    indexable = serializers.BooleanField()
