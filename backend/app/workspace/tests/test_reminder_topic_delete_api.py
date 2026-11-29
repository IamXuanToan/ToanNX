"""Kiểm quyền API chủ đề dùng chung, không phân biệt người tạo."""

from typing import Any

import pytest

from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.reminder_topic import ReminderTopic
from app.workspace.permissions.reminder_topic_permission import ReminderTopicPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/reminder-topics"


@pytest.mark.parametrize("system", [False, True])
def test_delete_shared_topic_permissions(user: Any, login: Any, client: Any, system: bool) -> None:
    topic = ReminderTopic.objects.create(
        owner=None if system else UserFactory(), name="Chủ đề xóa", is_system=system
    )
    url = f"{URL}/{topic.pk}"
    assert client.delete(url).status_code == 401
    assert login(user).delete(url).status_code == 403
    grant(user, P.DELETE)
    assert login(user).delete(url).status_code == 204
    assert login(user).delete(url).status_code == 404
