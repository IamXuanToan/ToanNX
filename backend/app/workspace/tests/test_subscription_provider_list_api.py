"""Kiểm thử endpoint list danh mục subscription-providers."""

from typing import Any, cast

import pytest

from app.system.models.user import User
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.subscription_provider import SubscriptionProvider
from app.workspace.permissions.subscription_provider_permission import SubscriptionProviderPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/subscription-providers"
EXTRA: dict[str, Any] = {}


def test_list_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Danh mục dùng chung chỉ cần quyền đọc; không cần manage_all."""
    own = SubscriptionProvider.objects.create(owner=user, name="Của tôi", **EXTRA)
    foreign = SubscriptionProvider.objects.create(owner=cast(User, UserFactory()), name="Người khác", **EXTRA)
    assert client.get(URL).status_code == 401
    assert login(user).get(URL).status_code == 403
    grant(user, P.READ)
    api = login(user)
    data = api.get(URL).json()
    assert data["success"] is True
    assert {row["id"] for row in data["data"]} == {str(own.pk), str(foreign.pk)}
    grant(user, P.MANAGE_ALL)
    assert str(foreign.pk) in {row["id"] for row in login(user).get(URL).json()["data"]}
