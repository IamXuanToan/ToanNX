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
def test_update_shared_topic_permissions(user: Any, login: Any, client: Any, system: bool) -> None:
    topic = ReminderTopic.objects.create(
        owner=None if system else UserFactory(), name="Chủ đề cũ", is_system=system
    )
    url = f"{URL}/{topic.pk}"
    assert client.patch(url, {"name": "Mới"}, format="json").status_code == 401
    assert login(user).patch(url, {"name": "Mới"}, format="json").status_code == 403
    grant(user, P.UPDATE)
    assert login(user).patch(url, {"name": "Mới"}, format="json").status_code == 200
    assert login(user).patch(url, {"name": ""}, format="json").status_code == 400
