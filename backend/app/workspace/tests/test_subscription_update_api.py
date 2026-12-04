"""Kiểm thử cập nhật Dịch vụ định kỳ: PATCH /api/v1/workspace/subscriptions/{id}."""

from datetime import date
from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.subscription import Subscription
from app.workspace.permissions.subscription_permission import SubscriptionPermission as P

pytestmark = pytest.mark.django_db


def test_update_overflow_keeps_existing_subscription(user: Any, login: Any, usd: Any) -> None:
    """Sửa giá vượt precision giữ nguyên bản ghi và trả lỗi ô số tiền.

    Args:
        user: Chủ gói có quyền sửa.
        login: Helper client xác thực.
        usd: Tiền tệ ngoại tệ đã seed.
    """
    sub = Subscription.objects.create(
        owner=user, name="QA before", currency=usd, amount=1, renew_date=date(2026, 12, 2)
    )
    grant(user, P.UPDATE)
    response = login(user).patch(
        f"/api/v1/workspace/subscriptions/{sub.pk}",
        {"name": "QA after", "amount": "999999999999.99", "exchange_rate": "1000001"},
        format="json",
    )
    assert response.status_code == 400 and "amount" in response.json()["error"]["details"]
    sub.refresh_from_db()
    assert sub.name == "QA before" and sub.amount == 1


class TestSubscriptionUpdateApi(BaseApiTestCase):
    """Kiểm thử PATCH cập nhật giá/trạng thái."""

    def test_update_success(self, user: Any, login: Any, vnd: Any) -> None:
        """Sửa giá/trạng thái gói và tính lại ngày gốc khi anchor_day bị xóa.

        Args:
            user: Người dùng test được cấp riêng quyền của luồng đang kiểm.
            login: Helper tạo client đã đăng nhập bằng endpoint thật trong test.
            vnd: Tiền tệ VNĐ đã seed trong PostgreSQL test local.
        """
        sub = Subscription.objects.create(
            owner=user,
            name="Domain",
            amount=250000,
            amount_vnd=250000,
            currency=vnd,
            renew_date=date(2026, 12, 1),
        )
        grant(user, P.UPDATE)
        res = login(user).patch(
            f"/api/v1/workspace/subscriptions/{sub.pk}",
            {"amount": "320000", "is_active": False},
            format="json",
        )
        data = self.assert_success(res)
        assert data["amount_vnd"] == "320000"
        assert data["is_active"] is False

        reset_anchor = login(user).patch(
            f"/api/v1/workspace/subscriptions/{sub.pk}",
            {"anchor_day": None, "renew_date": "2026-12-31"},
            format="json",
        )
        assert self.assert_success(reset_anchor)["anchor_day"] == 31
