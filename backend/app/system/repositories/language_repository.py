"""Repository truy vấn Language."""

from typing import Any

from app.core.repositories.core_repository import CoreRepository
from app.system.models.language import Language


class LanguageRepository(CoreRepository[Language]):
    """Truy vấn danh mục ngôn ngữ hệ thống."""

    model = Language

    def find_by_code(self, code: str) -> Language | None:
        """Tìm ngôn ngữ theo mã `code` viết thường.

        Args:
            code: Mã định danh hoặc mã xác minh cần đối chiếu.

        Returns:
            Bản ghi Language phù hợp điều kiện tra cứu, hoặc None khi không tìm thấy.
        """
        return self.get_queryset().filter(code=code.strip().lower()).first()

    def exists_code(self, code: str, *, exclude_pk: Any | None = None) -> bool:
        """Kiểm tra trùng mã ngôn ngữ.

        Args:
            code: Mã định danh hoặc mã xác minh cần đối chiếu.
            exclude_pk: Khóa chính cần bỏ qua khi kiểm trùng. Mặc định None.

        Returns:
            True khi có bản ghi dùng mã cần kiểm, có bỏ qua khóa chính được chỉ định nếu có.
        """
        qs = self.get_queryset().filter(code=code.strip().lower())
        if exclude_pk is not None:
            qs = qs.exclude(pk=exclude_pk)
        return qs.exists()

    def list_active(self) -> list[Language]:
        """Trả danh sách ngôn ngữ đang bật theo thứ tự hiển thị.

        Returns:
            Các ngôn ngữ đang bật, theo sort_order rồi code tăng dần.
        """
        return list(self.get_queryset().filter(is_active=True).order_by("sort_order", "code"))
