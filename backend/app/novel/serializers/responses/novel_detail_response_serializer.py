"""Serializer chi tiết truyện."""

from app.novel.serializers.responses.novel_list_response_serializer import (
    NovelListResponseSerializer,
)


class NovelDetailResponseSerializer(NovelListResponseSerializer):
    """Thông tin chi tiết đầy đủ của truyện."""

    class Meta(NovelListResponseSerializer.Meta):
        """Khai báo các trường và ghi đè metadata kế thừa của NovelDetailResponseSerializer."""

        fields: tuple[str, ...] = (*NovelListResponseSerializer.Meta.fields, "description", "owner_id")
