"""Kiểm thử tạo Phiếu Bảo hành: POST /api/v1/workspace/warranty-claims."""

from datetime import date
from typing import Any

import pytest

from app.core.constants.validation_details import VALIDATION_FIELD_CODES_KEY
from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.workspace.constants.workspace_error_code import WorkspaceErrorCode
from app.workspace.models.asset import Asset
from app.workspace.models.asset_warranty_claim import AssetWarrantyClaim
from app.workspace.permissions.asset_warranty_claim_permission import (
    AssetWarrantyClaimPermission as P,
)

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/warranty-claims"


def test_create_overflow_keeps_parent_asset_status(user: Any, login: Any, vnd: Any, usd: Any) -> None:
    """Chi phí quy đổi vượt cột không tạo phiếu hoặc đổi trạng thái thiết bị cha.

    Args:
        user: Chủ thiết bị có quyền tạo phiếu.
        login: Helper client xác thực.
        vnd: Tiền tệ của thiết bị.
        usd: Tiền tệ chi phí cần quy đổi.
    """
    asset = Asset.objects.create(owner=user, name="QA asset", currency=vnd, purchase_date=date(2026, 12, 2))
    grant(user, P.CREATE)
    response = login(user).post(
        URL,
        {
            "asset_id": str(asset.pk),
            "submitted_date": "2026-12-02",
            "service_center": "QA",
            "issue_description": "QA",
            "currency_id": str(usd.pk),
            "cost": "999999999999.99",
            "exchange_rate": "1000001",
        },
        format="json",
    )
    assert response.status_code == 400 and "cost" in response.json()["error"]["details"]
    asset.refresh_from_db()
    assert asset.status == Asset.Status.IN_USE
    assert not AssetWarrantyClaim.objects.filter(asset=asset).exists()


def test_create_invalid_return_date_has_translatable_metadata(user: Any, login: Any, vnd: Any) -> None:
    """Ngày trả trước ngày gửi không tạo phiếu hoặc đổi trạng thái cha.

    Args:
        user: Chủ thiết bị có quyền tạo phiếu.
        login: Helper client xác thực.
        vnd: Tiền tệ gốc của thiết bị.
    """
    asset = Asset.objects.create(owner=user, name="QA dates", currency=vnd, purchase_date=date(2026, 12, 2))
    grant(user, P.CREATE)
    response = login(user).post(
        URL,
        {
            "asset_id": str(asset.pk),
            "submitted_date": "2026-12-02",
            "returned_date": "2026-12-01",
            "service_center": "QA",
            "issue_description": "QA",
            "currency_id": str(vnd.pk),
        },
        format="json",
    )
    error = response.json()["error"]
    assert response.status_code == 400 and error["code"] == "VALIDATION_ERROR"
    assert (
        error["details"][VALIDATION_FIELD_CODES_KEY]["returned_date"]
        == WorkspaceErrorCode.CLAIM_RETURN_BEFORE_SUBMISSION
    )
    assert not AssetWarrantyClaim.objects.filter(asset=asset).exists()
    asset.refresh_from_db()
    assert asset.status == Asset.Status.IN_USE


class TestWarrantyClaimCreateApi(BaseApiTestCase):
    """Kiểm thử tự sinh `BH-YYYYMM-NNN`, kiểm `asset` thuộc owner, conflict code & đồng bộ Asset status."""

    def test_create_auto_code_syncs_asset_and_detects_conflict(self, user: Any, login: Any, vnd: Any) -> None:
        """Tự sinh mã phiếu, kiểm trùng mã/phạm vi thiết bị và đồng bộ trạng thái cha.

        Args:
            user: Người dùng test được cấp riêng quyền của luồng đang kiểm.
            login: Helper tạo client đã đăng nhập bằng endpoint thật trong test.
            vnd: Tiền tệ VNĐ đã seed trong PostgreSQL test local.
        """
        other = UserFactory()
        asset = Asset.objects.create(owner=user, name="Laptop", purchase_date=date(2026, 1, 1), currency=vnd)
        other_asset = Asset.objects.create(
            owner=other, name="Other", purchase_date=date(2026, 1, 1), currency=vnd
        )
        grant(user, P.CREATE)
        api = login(user)

        res1 = api.post(
            URL,
            {
                "asset_id": str(asset.pk),
                "claim_type": "WARRANTY",
                "submitted_date": "2026-11-05",
                "service_center": "TTBH Hãng",
                "issue_description": "Lỗi loa rè",
                "currency_id": str(vnd.pk),
            },
            format="json",
        )
        d1 = self.assert_success(res1, 201)
        assert d1["claim_code"] == "BH-202611-001"
        asset.refresh_from_db()
        assert asset.status == Asset.Status.IN_WARRANTY

        # Trùng mã phiếu cùng owner → 409 WORKSPACE_CLAIM_CODE_CONFLICT
        conflict = api.post(
            URL,
            {
                "asset_id": str(asset.pk),
                "claim_code": "BH-202611-001",
                "submitted_date": "2026-11-06",
                "service_center": "TTBH Hãng",
                "issue_description": "Gửi lại",
                "currency_id": str(vnd.pk),
            },
            format="json",
        )
        self.assert_error(conflict, 409, "WORKSPACE_CLAIM_CODE_CONFLICT")

        # Chọn thiết bị của người khác → 404
        forbidden_asset = api.post(
            URL,
            {
                "asset_id": str(other_asset.pk),
                "submitted_date": "2026-11-06",
                "service_center": "TTBH",
                "issue_description": "Test",
                "currency_id": str(vnd.pk),
            },
            format="json",
        )
        self.assert_error(forbidden_asset, 404, "NOT_FOUND")
