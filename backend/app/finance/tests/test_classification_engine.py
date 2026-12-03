"""Kiểm engine thuần đọc: dữ liệu dùng chung, một query và fallback regex lỗi/quá hạn."""

from typing import Any, NoReturn
from unittest.mock import Mock

import pytest
import regex

from app.finance.models.classification_rule import ClassificationRule
from app.finance.repositories.classification_rule_repository import ClassificationRuleRepository
from app.finance.services.classification_engine import ClassificationEngine
from app.finance.tests.helpers.finance_test_helper import make_platform


@pytest.mark.parametrize("failure", [TimeoutError(), regex.error("QA syntax")])
def test_search_rejects_failed_regex(monkeypatch: Any, caplog: Any, failure: Exception) -> None:
    """Regex lỗi/quá hạn không làm hỏng luồng nhận diện và không log nội dung mẫu.

    Args:
        monkeypatch: Fixture thay regex.search mà không chạy regex tốn CPU.
        caplog: Fixture ghi cảnh báo để kiểm không lộ nội dung.
        failure: Lỗi cú pháp hoặc timeout cần giả lập.
    """

    def failing_search(*args: Any, **kwargs: Any) -> NoReturn:
        """Ném lỗi được yêu cầu để kiểm nhánh fallback.

        Args:
            *args: Các tham số vị trí của regex.search.
            **kwargs: Cờ và timeout của regex.search.

        Raises:
            Exception: Lỗi regex hoặc timeout được parametrized bởi ca kiểm.
        """
        raise failure

    monkeypatch.setattr(regex, "search", failing_search)
    assert ClassificationEngine().search("QA", "PRIVATE_SAMPLE") is None
    assert "PRIVATE_SAMPLE" not in caplog.text
    assert len(caplog.records) == 1


def test_empty_content_skips_database() -> None:
    """Nội dung rỗng không tải toàn danh mục quy tắc dùng chung."""
    repository = Mock(spec=ClassificationRuleRepository)
    assert ClassificationEngine(repository).match("qa-owner", "   ") is None
    repository.active_for.assert_not_called()


@pytest.mark.django_db
def test_shared_match_loads_relations_in_one_query(
    user: Any, superuser: Any, django_assert_num_queries: Any
) -> None:
    """Một lần đọc đủ quy tắc/nền tảng khác người tạo, không N+1 khi truy cập tên nền tảng.

    Args:
        user: Người có giao dịch cần nhận diện.
        superuser: Người tạo danh mục dùng chung.
        django_assert_num_queries: Fixture đo số SQL thực tế của luồng đọc.
    """
    make_platform(superuser, "qa-match", "QA one query", pattern="SHARED")
    with django_assert_num_queries(1):
        match = ClassificationEngine().match(user.pk, "QA SHARED")
        assert match is not None and match.rule.platform.name == "QA one query"


@pytest.mark.django_db
def test_priority_and_created_order(user: Any, django_assert_num_queries: Any) -> None:
    """Ưu tiên lớn thắng, hòa thì mục cũ thắng, mục tắt không tham gia nhận diện.

    Args:
        user: Người tạo dữ liệu và gọi engine.
        django_assert_num_queries: Fixture kiểm một lượt tải danh mục.
    """
    platform = make_platform(user, "qa-order", "QA order")
    common = {"owner": user, "platform": platform, "pattern": "VALUE"}
    ClassificationRule.objects.create(**common, name="Low", priority=100)
    first = ClassificationRule.objects.create(**common, name="First", priority=200)
    ClassificationRule.objects.create(**common, name="Second", priority=200)
    ClassificationRule.objects.create(**common, name="Off", priority=999, is_active=False)
    with django_assert_num_queries(1):
        match = ClassificationEngine().match(user.pk, "VALUE")
        assert match is not None and match.rule.pk == first.pk
