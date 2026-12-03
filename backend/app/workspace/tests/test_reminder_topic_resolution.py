"""Phân giải danh mục chủ đề cho Trợ lý: ưu tiên tên chính xác và giữ phạm vi dùng chung."""

from typing import Any

import pytest

from app.workspace.models.reminder_topic import ReminderTopic
from app.workspace.services.reminder_topic_service import ReminderTopicService

pytestmark = pytest.mark.django_db


def test_exact_name_wins_over_earlier_partial_match(user: Any, django_assert_num_queries: Any) -> None:
    """Tên đầy đủ phải thắng kết quả chứa cụm từ dù mục gần đúng có thứ tự nhỏ hơn.

    Args:
        user: Caller phân giải danh mục dùng chung.
        django_assert_num_queries: Bộ đếm để giữ phân giải trong một query.
    """
    ReminderTopic.objects.create(owner=user, name="Công việc khác", sort_order=0)
    exact = ReminderTopic.objects.create(owner=user, name="Công việc", sort_order=100)
    with django_assert_num_queries(1):
        result = ReminderTopicService().resolve_for_actor(user, " Công việc ")
    assert result is not None and result.pk == exact.pk


def test_name_resolution_can_use_shared_topic_from_another_creator(user: Any) -> None:
    """Caller vẫn tìm được mẫu dùng chung có nguồn tạo khác.

    Args:
        user: Người dùng của tool, không phải người tạo mẫu seed.
    """
    topic = ReminderTopic.objects.create(owner=None, name="QA topic shared")
    result = ReminderTopicService().resolve_for_actor(user, "qa topic shared")
    assert result is not None and result.pk == topic.pk


def test_blank_topic_name_does_not_query(user: Any, django_assert_num_queries: Any) -> None:
    """Chuỗi trắng không quét danh mục hoặc chọn nhầm phần tử đầu.

    Args:
        user: Caller hợp lệ của service.
        django_assert_num_queries: Bộ đếm SQL cho nhánh đầu vào rỗng.
    """
    with django_assert_num_queries(0):
        assert ReminderTopicService().resolve_for_actor(user, " \t ") is None
