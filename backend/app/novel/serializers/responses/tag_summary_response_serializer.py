"""Serializer thông tin tóm tắt thẻ / hashtag."""

from rest_framework import serializers

from app.novel.models.tag import Tag


class TagSummaryResponseSerializer(serializers.ModelSerializer[Tag]):
    """Thông tin tóm tắt thẻ."""

    class Meta:
        """Khai báo model Tag và các trường biểu diễn dữ liệu."""

        model = Tag
        fields: tuple[str, ...] = ("id", "name", "slug")
