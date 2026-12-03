"""Kiểm thử tạo Dịch vụ định kỳ: POST /api/v1/workspace/subscriptions."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.workspace_option import WorkspaceOption
from app.workspace.permissions.subscription_permission import SubscriptionPermission as P

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/subscriptions"


def test_create_rejects_converted_amount_overflow(user: Any, login: Any, usd: Any) -> None:
    """Tiền quy đổi vượt precision trả 400 và không tạo dịch vụ.

    Args:
        user: Caller được cấp quyền tạo.
        login: Helper client xác thực.
        usd: Tiền tệ ngoại tệ đã seed.
    """
    from app.workspace.models.subscription import Subscription

    grant(user, P.CREATE)
    response = login(user).post(
        URL,
        {
            "name": "QA overflow",
            "amount": "999999999999.99",
            "exchange_rate": "1000001",
            "currency_id": str(usd.pk),
            "renew_date": "2026-12-02",
        },
        format="json",
    )
    assert response.status_code == 400
    assert "amount" in response.json()["error"]["details"]
    assert not Subscription.objects.filter(name="QA overflow").exists()


class TestSubscriptionCreateApi(BaseApiTestCase):
    """Kiểm thử tạo đầy đủ/tối thiểu, bắt buộc `custom_cycle_days > 0` khi chọn CUSTOM_DAYS và 401/403."""

    def test_payment_method_reference_and_wrong_kind(self, user: Any, login: Any, vnd: Any) -> None:
        """Liên kết phương thức dùng chung và từ chối danh mục sai nhóm.

        Args:
            user: Người dùng test được cấp riêng quyền của luồng đang kiểm.
            login: Helper tạo client đã đăng nhập bằng endpoint thật trong test.
            vnd: Tiền tệ VNĐ đã seed trong PostgreSQL test local.
        """
        grant(user, P.CREATE)
        option = WorkspaceOption.objects.create(
            owner=user, kind=WorkspaceOption.Kind.PAYMENT_METHOD, name="Tiền mặt"
        )
        payload = {
            "name": "Miễn phí",
            "amount": "0",
            "currency_id": str(vnd.pk),
            "renew_date": "2026-12-31",
            "payment_method_ref_id": str(option.pk),
        }
        data = self.assert_success(login(user).post(URL, payload, format="json"), 201)
        assert data["payment_method"] == "Tiền mặt"
        assert data["payment_method_ref"]["id"] == str(option.pk)
        other = WorkspaceOption.objects.create(
            owner=user, kind=WorkspaceOption.Kind.ASSET_BRAND, name="Sai nhóm"
        )
        payload["payment_method_ref_id"] = str(other.pk)
        self.assert_error(login(user).post(URL, payload, format="json"), 400, "VALIDATION_ERROR")

    def test_create_success_and_custom_cycle_validation(
        self, user: Any, login: Any, client: Any, vnd: Any
    ) -> None:
        """Tạo gói định kỳ, giữ ngày gốc, chặn thiếu ngày tùy chỉnh và field không cho phép.

        Args:
            user: Người dùng test được cấp riêng quyền của luồng đang kiểm.
            login: Helper tạo client đã đăng nhập bằng endpoint thật trong test.
            client: Client ẩn danh dùng kiểm nhánh 401.
            vnd: Tiền tệ VNĐ đã seed trong PostgreSQL test local.
        """
        self.assert_unauthorized(client.post(URL, {}, format="json"))
        self.assert_forbidden(login(user).post(URL, {}, format="json"), "PERMISSION_DENIED")

        grant(user, P.CREATE)
        api = login(user)

        missing_days = api.post(
            URL,
            {
                "name": "Gói Custom",
                "billing_cycle": "CUSTOM_DAYS",
                "amount": "100000",
                "currency_id": str(vnd.pk),
                "renew_date": "2026-12-31",
            },
            format="json",
        )
        self.assert_error(missing_days, 400, "WORKSPACE_CUSTOM_CYCLE_DAYS_REQUIRED")

        created = api.post(
            URL,
            {
                "name": "Cloudflare Pro",
                "provider": "Cloudflare",
                "category": "SAAS_TOOL",
                "billing_cycle": "MONTHLY",
                "amount": "500000",
                "currency_id": str(vnd.pk),
                "renew_date": "2026-01-31",
                "auto_renew": True,
                "payment_method": "Visa •••• 9999",
            },
            format="json",
        )
        data = self.assert_success(created, 201)
        assert data["anchor_day"] == 31
        assert data["amount_vnd"] == "500000"
        assert "notification_channels" not in data

        unknown_ch = api.post(
            URL,
            {
                "name": "Bad sub",
                "amount": "100000",
                "currency_id": str(vnd.pk),
                "renew_date": "2026-12-21",
                "notification_channels": ["WEBSITE"],
            },
            format="json",
        )
        self.assert_error(unknown_ch, 400, "VALIDATION_ERROR")
