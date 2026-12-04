"""Kiểm quyền API chủ đề dùng chung, không phân biệt người tạo."""

from typing import Any

import pytest

from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.reminder_topic import ReminderTopic
from app.workspace.permissions.reminder_topic_permission import ReminderTopicPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/reminder-topics"


def test_shared_topics_require_read(user: Any, login: Any, client: Any) -> None:
    """Có READ nhìn thấy danh mục do người khác tạo; ẩn danh/thiếu quyền bị từ chối.

    Args:
        user: Caller được cấp riêng quyền READ.
        login: Helper cấp client đã xác thực.
        client: Client ẩn danh để kiểm 401.
    """
    other = ReminderTopic.objects.create(owner=UserFactory(), name="Chủ đề dùng chung")
    assert client.get(URL).status_code == 401
    assert login(user).get(URL).status_code == 403
    grant(user, P.READ)
    assert str(other.pk) in {row["id"] for row in login(user).get(URL).json()["data"]}
