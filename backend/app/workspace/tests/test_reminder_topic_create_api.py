"""Kiểm quyền API chủ đề dùng chung, không phân biệt người tạo."""

from typing import Any

import pytest

from app.system.tests.helpers.permission_helper import grant
from app.workspace.permissions.reminder_topic_permission import ReminderTopicPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/reminder-topics"


def test_create_shared_topic_permissions(user: Any, login: Any, client: Any) -> None:
    payload = {"name": "Chủ đề chung", "color": "#2563EB"}
    assert client.post(URL, payload, format="json").status_code == 401
    assert login(user).post(URL, payload, format="json").status_code == 403
    grant(user, P.CREATE)
    assert login(user).post(URL, payload, format="json").status_code == 201
    assert login(user).post(URL, {"name": ""}, format="json").status_code == 400
