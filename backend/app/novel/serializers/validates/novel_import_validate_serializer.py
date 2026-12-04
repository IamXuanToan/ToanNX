"""Validate dữ liệu import truyện từ file template."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer
from app.novel.serializers.validates.novel_chapter_import_item_serializer import (
    NovelChapterImportItemSerializer,
)
from app.novel.serializers.validates.novel_info_import_serializer import NovelInfoImportSerializer

MAX_IMPORT_CHAPTERS = 1000


class NovelImportValidateSerializer(CoreValidateSerializer):
    """Toàn bộ cấu trúc JSON gói import."""

    format_version = serializers.CharField(required=False, default="1.0", help_text="Phiên bản mẫu.")
    novel = NovelInfoImportSerializer(help_text="Thông tin chi tiết truyện.")
    chapters = NovelChapterImportItemSerializer(many=True, help_text="Danh sách các chương truyện.")

    def validate_chapters(self, chapters: list[dict[str, object]]) -> list[dict[str, object]]:
        """Giới hạn số chương trong một gói import để tránh nghẽn transaction DB.

        Args:
            chapters: Danh sách chương trong gói nhập truyện.

        Returns:
            Chính danh sách chương đầu vào khi số lượng không vượt MAX_IMPORT_CHAPTERS.

        Raises:
            serializers.ValidationError: Giá trị trường không đáp ứng contract serializer.
        """
        if len(chapters) > MAX_IMPORT_CHAPTERS:
            raise serializers.ValidationError(f"Mỗi lần import tối đa {MAX_IMPORT_CHAPTERS} chương.")
        return chapters
