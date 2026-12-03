"""PATCH /finance/rules/{id}: ưu tiên ngoài biên không được ghi hoặc phá transaction."""

from typing import Any

import pytest

from app.finance.models.classification_rule import ClassificationRule
from app.finance.permissions.rule_permission import RulePermission
from app.finance.tests.helpers.finance_test_helper import make_platform
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db


def test_update_shared_rule_requires_permission(user: Any, superuser: Any, login: Any, client: Any) -> None:
    """Có UPDATE được sửa mục người khác tạo, thiếu quyền/đăng nhập vẫn bị từ chối.

    Args:
        user: Caller được cấp riêng quyền sửa.
        superuser: Người tạo ban đầu của danh mục, khác caller.
        login: Helper client đã xác thực.
        client: Client ẩn danh để kiểm 401.
    """
    platform = make_platform(superuser, "qa-permission", "QA permission")
    rule = ClassificationRule.objects.create(owner=superuser, platform=platform, name="QA", pattern="QA")
    url = f"/api/v1/finance/rules/{rule.pk}"
    assert client.patch(url, {"priority": 200}, format="json").status_code == 401
    assert login(user).patch(url, {"priority": 200}, format="json").status_code == 403
    grant(user, RulePermission.UPDATE)
    response = login(user).patch(url, {"priority": 200}, format="json")
    assert response.status_code == 200 and response.json()["data"]["priority"] == 200


@pytest.mark.parametrize("priority", [2**31, -(2**31) - 1])
def test_update_rejects_priority_outside_database_integer(superuser: Any, login: Any, priority: int) -> None:
    """Ưu tiên quá biên bị từ chối, giữ giá trị cũ.

    Args:
        superuser: Caller có quyền sửa quy tắc.
        login: Helper client đã xác thực.
        priority: Giá trị ngay ngoài biên int32.
    """
    platform = make_platform(superuser, "qa-range", "QA range")
    rule = ClassificationRule.objects.create(
        owner=superuser, platform=platform, name="QA", pattern="QA", priority=100
    )
    api = login(superuser)
    api.raise_request_exception = False
    response = api.patch(f"/api/v1/finance/rules/{rule.pk}", {"priority": priority}, format="json")
    assert response.status_code == 400
    assert "priority" in response.json()["error"]["details"]
    rule.refresh_from_db()
    assert rule.priority == 100
