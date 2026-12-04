"""Thống kê toàn bộ link cá nhân và nhóm link có lượt truy cập cao nhất."""

from typing import Any

from rest_framework import serializers

from app.utilities.serializers.responses.short_link_list_response_serializer import (
    ShortLinkListResponseSerializer,
)


class ShortLinkStatsResponseSerializer(serializers.Serializer[dict[str, Any]]):
    """Số liệu không phân trang, luôn giới hạn owner hiện tại kể cả ADMIN."""

    total = serializers.IntegerField(read_only=True, help_text="Tổng link chưa xóa của tài khoản hiện tại.")
    total_clicks = serializers.IntegerField(read_only=True, help_text="Tổng lượt truy cập mọi link chưa xóa.")
    top_links = ShortLinkListResponseSerializer(
        many=True, read_only=True, help_text="Tối đa năm link nhiều lượt truy cập nhất, thứ tự ổn định."
    )
