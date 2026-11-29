"""Kiểm thử endpoint delete danh mục subscription-providers."""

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


def test_delete_permissions_for_shared_catalog(user: Any, login: Any, client: Any) -> None:
    """Xóa mềm đúng owner; không làm mất danh mục người khác."""
    own = SubscriptionProvider.objects.create(owner=user, name="Của tôi", **EXTRA)
    other = SubscriptionProvider.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
    url = f"{URL}/{own.pk}"
    assert client.delete(url).status_code == 401
    assert login(user).delete(url).status_code == 403
    grant(user, P.DELETE)
    api = login(user)
    assert api.delete(f"{URL}/{other.pk}").status_code == 204
    assert api.delete(url).status_code == 204
    own.refresh_from_db()
    assert own.deleted_at is not None
    grant(user, P.MANAGE_ALL)
    assert login(user).delete(f"{URL}/{other.pk}").status_code == 404
