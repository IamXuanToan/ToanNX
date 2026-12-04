"""Kiểm thử endpoint bulk_update danh mục subscription-providers."""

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


def test_bulk_update_is_atomic(user: Any, login: Any, client: Any) -> None:
    """Không cập nhật một phần khi lô có tài nguyên không tồn tại."""
    own = SubscriptionProvider.objects.create(owner=user, name="Của tôi", **EXTRA)
    other = SubscriptionProvider.objects.create(owner=cast(User, UserFactory()), name="Khác", **EXTRA)
    url = URL + "/bulk-update"
    payload = {"ids": [str(own.pk)], "is_active": False}
    assert client.post(url, payload, format="json").status_code == 401
    assert login(user).post(url, payload, format="json").status_code == 403
    grant(user, P.UPDATE)
    api = login(user)
    assert (
        api.post(
            url, {**payload, "ids": [str(own.pk), "ffffffff-ffff-ffff-ffff-ffffffffffff"]}, format="json"
        ).status_code
        == 404
    )
    own.refresh_from_db()
    assert own.is_active is True

    shared = {**payload, "ids": [str(own.pk), str(other.pk)]}
    # Quyền danh mục áp dụng cả mục do người khác tạo.
    assert api.post(url, shared, format="json").json()["data"]["count"] == 2
