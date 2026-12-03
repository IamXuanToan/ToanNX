"""Kiểm query feed Donate công khai trước khi gọi service và tạo OFFSET."""

from typing import Any

from rest_framework import serializers

from app.core.constants.defaults import MAX_DEEP_PAGE_NUMBER
from app.core.serializers.core_validate_serializer import CoreValidateSerializer


class DonationPublicFeedQueryValidateSerializer(CoreValidateSerializer):
    """Chặn số trang quá lớn, giữ tương thích giới hạn limit 1–100 của feed."""

    page = serializers.IntegerField(required=False, default=1, max_value=MAX_DEEP_PAGE_NUMBER)
    limit = serializers.IntegerField(required=False, default=20)

    def to_internal_value(self, data: Any) -> Any:
        """Giữ hành vi query rỗng dùng mặc định của endpoint hiện hữu.

        Args:
            data: QueryDict hoặc mapping query params từ request.

        Returns:
            Dữ liệu hợp lệ với page/limit đã áp mặc định.

        Raises:
            serializers.ValidationError: Query không hợp lệ hoặc page vượt giới hạn.
        """
        if hasattr(data, "copy"):
            data = data.copy()
            for key in ("page", "limit"):
                if data.get(key) == "":
                    data.pop(key)
        return super().to_internal_value(data)
