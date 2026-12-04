"""Thay nhà cung cấp giữ URL quản lý riêng đã được người dùng sửa."""

from datetime import date
from typing import Any

import pytest

from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.subscription import Subscription
from app.workspace.models.subscription_provider import SubscriptionProvider
from app.workspace.permissions.subscription_permission import SubscriptionPermission
from app.workspace.permissions.subscription_provider_permission import SubscriptionProviderPermission as P

pytestmark = pytest.mark.django_db


def test_replace_preserves_subscription_url(user: Any, login: Any, vnd: Any) -> None:
    """Cập nhật snapshot tên, không ghi đè URL billing của dịch vụ cũ."""
    old = SubscriptionProvider.objects.create(owner=user, name="Nhà cung cấp cũ")
    new = SubscriptionProvider.objects.create(
        owner=user, name="Nhà cung cấp mới", default_manage_url="https://example.com/default"
    )
    subscription = Subscription.objects.create(
        owner=user,
        name="Dịch vụ",
        provider=old.name,
        provider_ref=old,
        currency=vnd,
        renew_date=date(2026, 12, 1),
        manage_url="https://example.com/my-project",
    )
    grant(user, P.DELETE, P.UPDATE)
    url = f"/api/v1/workspace/subscription-providers/{old.pk}/replace"
    assert login(user).post(url, {"replacement_id": str(new.pk)}, format="json").status_code == 403
    grant(user, SubscriptionPermission.UPDATE)
    response = login(user).post(url, {"replacement_id": str(new.pk)}, format="json")
    assert response.status_code == 200, response.content
    subscription.refresh_from_db()
    assert subscription.provider == new.name
    assert subscription.provider_ref_id == new.pk
    assert subscription.manage_url == "https://example.com/my-project"
