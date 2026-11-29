"""Kiểm thử endpoint history danh mục subscription-providers."""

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


def test_history_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Nhật ký cũng kiểm read/owner, không lộ ID bản ghi người khác."""
    own = SubscriptionProvider.objects.create(owner=user, name="Của tôi", **EXTRA)
    other = SubscriptionProvider.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
    url = f"{URL}/{own.pk}/history"
    assert client.get(url).status_code == 401
    assert login(user).get(url).status_code == 403
    grant(user, P.READ)
    api = login(user)
    assert api.get(url).status_code == 200
    assert api.get(f"{URL}/{other.pk}/history").status_code == 200
