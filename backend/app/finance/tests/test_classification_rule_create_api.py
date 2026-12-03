"""POST /finance/rules: ranh giới số nguyên của PostgreSQL và regex đầu vào."""

from typing import Any

import pytest

from app.finance.permissions.rule_permission import RulePermission
from app.finance.tests.helpers.finance_test_helper import make_platform
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/finance/rules"


def test_create_requires_permission(user: Any, login: Any, client: Any) -> None:
    """Ẩn danh/thiếu CREATE bị từ chối; quyền CREATE đủ để thêm quy tắc dùng chung.

    Args:
        user: Caller được cấp riêng quyền tạo trong test.
        login: Helper client đã xác thực.
        client: Client ẩn danh để kiểm 401.
    """
    platform = make_platform(user, "qa-permission", "QA permission")
    payload = {"name": "QA", "platform_id": str(platform.pk), "pattern": "QA"}
    assert client.post(URL, payload, format="json").status_code == 401
    assert login(user).post(URL, payload, format="json").status_code == 403
    grant(user, RulePermission.CREATE)
    response = login(user).post(URL, payload, format="json")
    assert response.status_code == 201 and response.json()["data"]["priority"] == 100


@pytest.mark.parametrize("priority", [2**31, -(2**31) - 1])
def test_create_rejects_priority_outside_database_integer(superuser: Any, login: Any, priority: int) -> None:
    """Ưu tiên ngoài integer DB phải trả 400 tại field thay vì DataError/500.

    Args:
        superuser: Caller có quyền tạo quy tắc dùng chung.
        login: Helper client đã xác thực.
        priority: Một trong hai giá trị ngay ngoài biên int32.
    """
    platform = make_platform(superuser, "qa-range", "QA range")
    api = login(superuser)
    api.raise_request_exception = False
    response = api.post(
        URL,
        {"name": "QA", "platform_id": str(platform.pk), "pattern": "QA", "priority": priority},
        format="json",
    )
    assert response.status_code == 400
    assert "priority" in response.json()["error"]["details"]


@pytest.mark.parametrize("priority", [-(2**31), 2**31 - 1])
def test_create_accepts_database_integer_boundaries(superuser: Any, login: Any, priority: int) -> None:
    """Hai biên hợp lệ vẫn giữ đúng giá trị qua API/DB.

    Args:
        superuser: Caller có quyền tạo quy tắc.
        login: Helper client đã xác thực.
        priority: Biên nhỏ/lớn hợp lệ của cột integer.
    """
    platform = make_platform(superuser, "qa-range", "QA range")
    response = login(superuser).post(
        URL,
        {"name": "QA", "platform_id": str(platform.pk), "pattern": "QA", "priority": priority},
        format="json",
    )
    assert response.status_code == 201 and response.json()["data"]["priority"] == priority
