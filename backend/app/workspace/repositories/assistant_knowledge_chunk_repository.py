"""Repository đoạn tri thức Trợ lý AI: đọc gọn cho tìm kiếm từ khóa, tìm gần nhất bằng pgvector."""

from typing import Any

from pgvector.django import CosineDistance

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.assistant_knowledge_chunk import AssistantKnowledgeChunk


class AssistantKnowledgeChunkRepository(CoreRepository[AssistantKnowledgeChunk]):
    """Chỉ repository chạm ORM; dữ liệu nhỏ (vài trăm đoạn) nên đọc toàn bộ cho xếp hạng từ khóa."""

    model = AssistantKnowledgeChunk

    def list_for_search(self) -> list[dict[str, Any]]:
        """Toàn bộ đoạn còn hiệu lực (không kèm vector) để xếp hạng từ khóa.

        Returns:
            Các dòng id, source, heading và content của tri thức, theo source rồi heading.
        """
        rows = self.get_queryset().order_by("source", "heading").values("id", "source", "heading", "content")
        return [dict(row) for row in rows]

    def list_index(self) -> dict[tuple[str, str], AssistantKnowledgeChunk]:
        """Map `(source, heading)` → bản ghi để đồng bộ theo mã băm.

        Returns:
            Các dòng chỉ mục tri thức và metadata cần dùng cho tìm kiếm hoặc kiểm phiên bản.
        """
        return {(row.source, row.heading): row for row in self.get_queryset()}

    def list_missing_embedding(self, model_name: str, limit: int) -> list[AssistantKnowledgeChunk]:
        """Đoạn chưa có vector hoặc vector của model khác.

        Args:
            model_name: Tên model trong registry cần tra metadata.
            limit: Số phần tử tối đa cần lấy hoặc xử lý.

        Returns:
            Tối đa limit chunk thiếu embedding hoặc đang dùng model khác, theo source rồi heading.
        """
        return list(
            self.get_queryset()
            .exclude(embedding__isnull=False, embedding_model=model_name)
            .order_by("source", "heading")[:limit]
        )

    def nearest(self, vector: list[float], model_name: str, limit: int) -> list[dict[str, Any]]:
        """Đoạn gần nhất theo cosine (chỉ so vector cùng model embedding).

        Args:
            vector: Vector embedding dùng để tìm độ tương đồng.
            model_name: Tên model trong registry cần tra metadata.
            limit: Số phần tử tối đa cần lấy hoặc xử lý.

        Returns:
            Tối đa limit chunk có embedding đúng model, kèm distance và sắp theo khoảng cách cosine tăng dần.
        """
        rows = (
            self.get_queryset()
            .filter(embedding__isnull=False, embedding_model=model_name)
            .annotate(distance=CosineDistance("embedding", vector))
            .order_by("distance")
            .values("id", "source", "heading", "content", "distance")[:limit]
        )
        return [dict(row) for row in rows]

    def set_embedding(self, chunk: AssistantKnowledgeChunk, vector: list[float], model_name: str) -> None:
        """Ghi vector cho một đoạn (không đổi audit người dùng).

        Args:
            chunk: Đoạn nội dung hoặc tri thức đang được xử lý.
            vector: Vector embedding dùng để tìm độ tương đồng.
            model_name: Tên model trong registry cần tra metadata.
        """
        self.update_where({"embedding": vector, "embedding_model": model_name}, pk=chunk.pk)

    def remove_where_not_in(self, keys: set[tuple[str, str]]) -> int:
        """Xóa cứng đoạn không còn trong nguồn (dữ liệu hệ thống sinh lại được, không cần xóa mềm).

        Args:
            keys: Các khóa được dùng để chọn hoặc kiểm dữ liệu.

        Returns:
            Số chunk lỗi thời bị xóa cứng; 0 khi mọi khóa trong chỉ mục vẫn còn trong keys.
        """
        stale = [row.pk for key, row in self.list_index().items() if key not in keys]
        if not stale:
            return 0
        return self.hard_delete_where(pk__in=stale)
