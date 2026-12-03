"""So nội dung chuyển khoản với quy tắc dùng chung (thuần đọc, timeout từng regex)."""

import logging
from typing import Any

import regex

from app.finance.constants.finance_defaults import RULE_REGEX_TIMEOUT_SECONDS
from app.finance.repositories.classification_rule_repository import ClassificationRuleRepository
from app.finance.types.rule_match import RuleMatch
from app.finance.utils.content_normalizer import normalize_content

logger = logging.getLogger(__name__)


class ClassificationEngine:
    """Ưu tiên giảm dần, cùng ưu tiên thì quy tắc tạo trước; quy tắc đầu tiên khớp thắng."""

    def __init__(self, repository: ClassificationRuleRepository | None = None) -> None:
        """Khởi tạo repository dùng chung cho một lượt nhận diện.

        Args:
            repository: Repository quy tắc, mặc định tạo khi không truyền.
        """
        self.repository = repository or ClassificationRuleRepository()

    def match(self, owner_id: Any, content: str) -> RuleMatch | None:
        """Tìm quy tắc đang bật đầu tiên khớp nội dung đã chuẩn hóa.

        Args:
            owner_id: Ngữ cảnh tương thích, danh mục không lọc theo owner.
            content: Nội dung giao dịch, không ghi vào log.

        Returns:
            Quy tắc và đoạn khớp, hoặc None khi không khớp/nội dung rỗng.
        """
        text = normalize_content(content)
        if not text:
            return None
        for rule in self.repository.active_for(owner_id):
            found = self.search(rule.pattern, text, rule_id=rule.pk)
            if found is not None:
                return RuleMatch(rule=rule, matched_text=found)
        return None

    def search(self, pattern: str, normalized: str, rule_id: Any = None) -> str | None:
        """Tìm đoạn khớp đầu tiên; regex lỗi/quá hạn được ghi cảnh báo và coi là không khớp.

        Args:
            pattern: Regex cần chạy với cờ không phân biệt chữ hoa/thường.
            normalized: Nội dung đã chuẩn hóa.
            rule_id: ID an toàn dùng trong log cảnh báo, bỏ trống khi thử nháp.

        Returns:
            Đoạn khớp (có thể rỗng), hoặc None khi không khớp/lỗi/quá hạn.
        """
        try:
            found = regex.search(
                pattern, normalized, flags=regex.IGNORECASE, timeout=RULE_REGEX_TIMEOUT_SECONDS
            )
        except TimeoutError:
            logger.warning("Quy tắc %s chạy quá thời gian", rule_id)
            return None
        except regex.error:
            logger.warning("Quy tắc %s có regex lỗi", rule_id)
            return None
        return found.group(0) if found else None

    def is_valid(self, pattern: str) -> bool:
        """Kiểm cú pháp regex mà không chạy trên nội dung mẫu.

        Args:
            pattern: Biểu thức cần biên dịch.

        Returns:
            True khi biên dịch thành công, False khi sai cú pháp.
        """
        try:
            regex.compile(pattern)
        except regex.error:
            return False
        return True
