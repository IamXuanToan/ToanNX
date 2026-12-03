"""Kiểm thử cập nhật Thiết bị: PATCH /api/v1/workspace/assets/{id}."""

from datetime import date
from decimal import Decimal
from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.attachment import Attachment
from app.system.models.exchange_rate import ExchangeRate
from app.system.permissions.attachment_permission import AttachmentPermission
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.asset import Asset
from app.workspace.permissions.asset_permission import AssetPermission as P

pytestmark = pytest.mark.django_db


def test_invoice_relation_replace_clear_and_private_denial(user: Any, login: Any, vnd: Any) -> None:
    """Repository thay/gỡ đúng file; file riêng tư người khác bị chặn và rollback thay đổi tên.

    Args:
        user: Chủ thiết bị và chứng từ được phép dùng.
        login: Helper client xác thực.
        vnd: Tiền tệ gốc đã seed.
    """
    asset = Asset.objects.create(
        owner=user, name="QA invoices", currency=vnd, purchase_date=date(2026, 12, 2)
    )
    other = UserFactory()
    common = {
        "content_type": "application/pdf",
        "size": 10,
        "visibility": Attachment.Visibility.PRIVATE,
        "file": "private/qa-test.pdf",
    }
    old = Attachment.objects.create(created_by=user, original_name="old.pdf", **common)
    new = Attachment.objects.create(created_by=user, original_name="new.pdf", **common)
    foreign = Attachment.objects.create(created_by=other, original_name="foreign.pdf", **common)
    asset.invoice_attachments.set([old])
    grant(user, P.UPDATE, AttachmentPermission.FILE_READ, AttachmentPermission.FILE_UPDATE)
    api = login(user)
    url = f"/api/v1/workspace/assets/{asset.pk}"
    response = api.patch(url, {"invoice_attachment_ids": [str(new.pk)]}, format="json")
    assert response.status_code == 200 and [
        file["id"] for file in response.json()["data"]["invoice_attachments"]
    ] == [str(new.pk)]
    denied = api.patch(
        url, {"name": "QA forbidden", "invoice_attachment_ids": [str(foreign.pk)]}, format="json"
    )
    assert denied.status_code == 404
    asset.refresh_from_db()
    assert asset.name == "QA invoices" and list(asset.invoice_attachments.values_list("pk", flat=True)) == [
        new.pk
    ]
    cleared = api.patch(url, {"invoice_attachment_ids": []}, format="json")
    assert cleared.status_code == 200 and cleared.json()["data"]["invoice_attachments"] == []


def test_update_overflow_rolls_back_price_and_name(user: Any, login: Any, usd: Any) -> None:
    """PATCH lỗi số quy đổi không ghi dở giá hoặc các field khác.

    Args:
        user: Chủ thiết bị có quyền sửa.
        login: Helper client xác thực.
        usd: Tiền tệ ngoại tệ đã seed.
    """
    mine = Asset.objects.create(
        owner=user, name="QA before", currency=usd, purchase_date=date(2026, 12, 2), purchase_price=1
    )
    grant(user, P.UPDATE)
    response = login(user).patch(
        f"/api/v1/workspace/assets/{mine.pk}",
        {"name": "QA after", "purchase_price": "999999999999.99", "exchange_rate": "1000001"},
        format="json",
    )
    assert response.status_code == 400
    mine.refresh_from_db()
    assert mine.name == "QA before" and mine.purchase_price == 1


class TestAssetUpdateApi(BaseApiTestCase):
    """Kiểm thử sửa thiết bị, đổi ngoại tệ tính lại VNĐ, cô lập owner & 401/403."""

    def test_update_success_and_currency_recalc(
        self, user: Any, login: Any, vnd: Any, usd: Any, client: Any
    ) -> None:
        """Sửa thiết bị tính lại tiền VNĐ, từ chối ẩn danh/thiếu quyền và tài nguyên người khác.

        Args:
            user: Người dùng test được cấp riêng quyền của luồng đang kiểm.
            login: Helper tạo client đã đăng nhập bằng endpoint thật trong test.
            vnd: Tiền tệ VNĐ đã seed trong PostgreSQL test local.
            usd: Tiền tệ USD đã seed trong PostgreSQL test local.
            client: Client ẩn danh dùng kiểm nhánh 401.
        """
        other = UserFactory()
        mine = Asset.objects.create(
            owner=user, name="Màn Dell", purchase_date=date(2026, 11, 1), currency=vnd
        )
        theirs = Asset.objects.create(owner=other, name="Khác", purchase_date=date(2026, 11, 1), currency=vnd)

        self.assert_unauthorized(client.patch(f"/api/v1/workspace/assets/{mine.pk}", {}, format="json"))
        self.assert_forbidden(
            login(user).patch(f"/api/v1/workspace/assets/{mine.pk}", {}, format="json"),
            "PERMISSION_DENIED",
        )

        grant(user, P.UPDATE)
        api = login(user)
        ExchangeRate.objects.create(
            currency=usd,
            rate_date=date(2026, 11, 1),
            rate=Decimal("25000"),
            source=ExchangeRate.Source.MANUAL,
        )
        res = api.patch(
            f"/api/v1/workspace/assets/{mine.pk}",
            {"name": "Màn Dell U2723QE", "currency_id": str(usd.pk), "purchase_price": "500"},
            format="json",
        )
        data = self.assert_success(res)
        assert data["name"] == "Màn Dell U2723QE"
        assert data["purchase_price_vnd"] == "12500000"

        self.assert_error(
            api.patch(f"/api/v1/workspace/assets/{theirs.pk}", {"name": "X"}, format="json"),
            404,
            "NOT_FOUND",
        )
