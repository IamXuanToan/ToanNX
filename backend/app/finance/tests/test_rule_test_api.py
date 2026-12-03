"""Quy tắc nhận diện: regex sai, thử nội dung có dấu, nhận diện lại."""

from typing import Any

import pytest

from app.finance.permissions.rule_permission import RulePermission
from app.finance.tests.helpers.finance_test_helper import make_platform
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db


def test_invalid_regex_rejected(superuser: Any, login: Any) -> None:
    """Regex sai cú pháp bị từ chối trước khi lưu quy tắc.

    Args:
        superuser: Caller có đủ quyền tạo danh mục.
        login: Helper client đã xác thực.
    """
    platform = make_platform(superuser, "fb", "Facebook")
    response = login(superuser).post(
        "/api/v1/finance/rules",
        {"name": "x", "platform_id": str(platform.pk), "pattern": "(abc"},
        format="json",
    )
    assert response.json()["error"]["code"] == "FINANCE_RULE_PATTERN_INVALID"


def test_match_ignores_accents(superuser: Any, login: Any) -> None:
    """Chuẩn hóa dấu tiếng Việt trước khi nhận diện quy tắc.

    Args:
        superuser: Caller có quyền đọc/thử quy tắc.
        login: Helper client đã xác thực.
    """
    make_platform(superuser, "fb", "Facebook", pattern="THANH TOAN")
    response = login(superuser).post(
        "/api/v1/finance/rules/test", {"content": "Thanh toán quảng cáo"}, format="json"
    )
    data = response.json()["data"]
    assert data["platform_name"] == "Facebook" and data["matched_text"] == "THANH TOAN"


def test_try_shared_rules_requires_read(user: Any, superuser: Any, login: Any, client: Any) -> None:
    """Quyền READ đủ để thử danh mục chung của người khác; ẩn danh/thiếu quyền bị chặn.

    Args:
        user: Caller được cấp riêng quyền READ.
        superuser: Người tạo quy tắc dùng chung.
        login: Helper client đã xác thực.
        client: Client ẩn danh.
    """
    make_platform(superuser, "qa-shared", "QA shared", pattern="SHARED")
    payload = {"content": "QA SHARED"}
    url = "/api/v1/finance/rules/test"
    assert client.post(url, payload, format="json").status_code == 401
    assert login(user).post(url, payload, format="json").status_code == 403
    grant(user, RulePermission.READ)
    response = login(user).post(url, payload, format="json")
    assert response.status_code == 200
    assert response.json()["data"]["platform_name"] == "QA shared"
