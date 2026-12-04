"""Quy tắc nhận diện dùng chung: kiểm regex, nền tảng khả dụng và thử nội dung."""

from typing import Any

from django.db import transaction

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.core.services.core_crud_service import CoreCrudService
from app.finance.constants.finance_error_code import FinanceErrorCode
from app.finance.models.classification_rule import ClassificationRule
from app.finance.permissions.rule_permission import RulePermission
from app.finance.repositories.classification_rule_repository import ClassificationRuleRepository
from app.finance.services.classification_engine import ClassificationEngine
from app.finance.services.platform_service import PlatformService
from app.finance.utils.content_normalizer import normalize_content


class ClassificationRuleService(CoreCrudService[ClassificationRule, ClassificationRuleRepository]):
    """CRUD danh mục dùng chung; owner chỉ ghi người tạo, dữ liệu giao dịch vẫn riêng tư."""

    repository_class = ClassificationRuleRepository
    # Danh mục dùng chung; owner chỉ là thông tin nguồn tạo cũ.
    owner_field = None
    manage_all_permission = RulePermission.MANAGE_ALL.code

    def __init__(
        self,
        repository: ClassificationRuleRepository | None = None,
        platform_service: PlatformService | None = None,
        engine: ClassificationEngine | None = None,
    ) -> None:
        """Khởi tạo phụ thuộc dùng lại cho CRUD và thử nhận diện.

        Args:
            repository: Repository quy tắc, mặc định tạo khi không truyền.
            platform_service: Service kiểm nền tảng dùng chung khả dụng.
            engine: Engine regex có timeout, mặc định dùng cùng repository.
        """
        super().__init__(repository or ClassificationRuleRepository())
        self.platform_service = platform_service or PlatformService()
        self.engine = engine or ClassificationEngine(self.repository)

    def create(self, actor: Any, data: dict[str, Any]) -> ClassificationRule:
        """Tạo quy tắc với regex hợp lệ và nền tảng actor được phép dùng.

        Args:
            actor: Người thao tác, được ghi nhận làm nguồn tạo.
            data: Dữ liệu đã qua serializer validate.

        Returns:
            Quy tắc dùng chung vừa tạo.

        Raises:
            BusinessRuleError: Regex sai hoặc nền tảng không dùng được.
        """
        self._check(actor, data)
        return super().create(actor, {**data, "owner": actor})

    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> ClassificationRule:
        """Kiểm quyền ghi/khóa bản ghi trước khi validate và cập nhật danh mục dùng chung.

        Args:
            actor: Người thao tác đã được kiểm quyền endpoint.
            pk: ID quy tắc cần sửa, không giới hạn theo người tạo.
            data: Các field cần cập nhật.

        Returns:
            Quy tắc sau cập nhật trong cùng giao dịch.

        Raises:
            NotFoundError: Bản ghi không tồn tại hoặc không khả dụng.
            BusinessRuleError: Regex hoặc nền tảng không hợp lệ.
        """
        with transaction.atomic():
            self.get_for_write(actor, pk)
            self._check(actor, data)
            return super().update(actor, pk, data)

    def test(self, actor: Any, content: str, pattern: str | None) -> dict[str, Any]:
        """Thử regex đang soạn hoặc bộ quy tắc dùng chung, không ghi dữ liệu giao dịch.

        Args:
            actor: Người gọi dùng ngữ cảnh tương thích của engine.
            content: Nội dung mẫu cần chuẩn hóa và so khớp.
            pattern: Regex riêng; bỏ trống để chạy danh mục đang bật.

        Returns:
            Nội dung chuẩn hóa, quy tắc DB khớp (nếu có) và đoạn khớp.

        Raises:
            BusinessRuleError: Regex riêng không biên dịch được.
        """
        normalized = normalize_content(content)
        if pattern:
            self._check_pattern(pattern)
            return {
                "normalized": normalized,
                "rule": None,
                "matched_text": self.engine.search(pattern, normalized),
            }
        match = self.engine.match(actor.pk, content)
        return {
            "normalized": normalized,
            "rule": match.rule if match else None,
            "matched_text": match.matched_text if match else None,
        }

    def _check(self, actor: Any, data: dict[str, Any]) -> None:
        """Kiểm những field thực sự có trong dữ liệu tạo hoặc sửa.

        Args:
            actor: Người thao tác để kiểm nền tảng khả dụng.
            data: Dữ liệu đã validate, có thể chỉ chứa một phần field.

        Raises:
            BusinessRuleError: Regex sai hoặc nền tảng không dùng được.
            NotFoundError: Nền tảng không tồn tại.
        """
        if "pattern" in data:
            self._check_pattern(data["pattern"])
        if data.get("platform_id"):
            self.platform_service.get_usable(actor, data["platform_id"])

    def _check_pattern(self, pattern: str) -> None:
        """Từ chối regex không biên dịch được trước khi ghi DB hoặc thử nội dung.

        Args:
            pattern: Biểu thức regex đã giới hạn độ dài tại serializer.

        Raises:
            BusinessRuleError: Regex sai cú pháp.
        """
        if not self.engine.is_valid(pattern):
            raise BusinessRuleError("Regex không hợp lệ.", code=FinanceErrorCode.RULE_PATTERN_INVALID)
