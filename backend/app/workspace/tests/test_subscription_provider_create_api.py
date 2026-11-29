"""Kiểm thử endpoint create danh mục subscription-providers."""

from typing import Any

import pytest

from app.system.tests.helpers.permission_helper import grant
from app.workspace.permissions.subscription_provider_permission import SubscriptionProviderPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/subscription-providers"
EXTRA: dict[str, Any] = {}


def test_create_validation_and_permissions(user: Any, client: Any, login: Any) -> None:
    """Đủ/tối thiểu/sai dữ liệu và các nhánh 401/403; owner do server quyết định."""
    assert client.post(URL, {}, format="json").status_code == 401
    assert login(user).post(URL, {}, format="json").status_code == 403
    grant(user, P.CREATE)
    api = login(user)
    assert api.post(URL, {**EXTRA, "name": ""}, format="json").status_code == 400
    minimal = api.post(URL, {**EXTRA, "name": "Danh mục mới"}, format="json")
    assert minimal.status_code == 201
    assert minimal.json()["success"] is True
    assert minimal.json()["data"]["owner_id"] == str(user.pk)
    full = api.post(URL, {**EXTRA, "name": "Tên đầy đủ", "sort_order": 5, "is_active": False}, format="json")
    assert full.status_code == 201
    assert full.json()["data"]["is_active"] is False
    assert api.post(URL, {**EXTRA, "name": "danh mục mới"}, format="json").status_code == 409
