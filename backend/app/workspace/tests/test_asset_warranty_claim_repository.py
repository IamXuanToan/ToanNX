"""Kiểm SQL và dữ liệu phiếu mở phục vụ đồng bộ trạng thái thiết bị."""

from datetime import date
from typing import Any

import pytest
from django.utils import timezone

from app.workspace.models.asset import Asset
from app.workspace.models.asset_warranty_claim import AssetWarrantyClaim
from app.workspace.repositories.asset_warranty_claim_repository import AssetWarrantyClaimRepository

pytestmark = pytest.mark.django_db


def test_latest_open_claim_uses_one_query_without_files(
    user: Any, vnd: Any, django_assert_num_queries: Any
) -> None:
    """Chỉ một SQL, bỏ phiếu đã đóng/xóa và giữ đúng phiếu mở mới nhất.

    Args:
        user: Người tạo dữ liệu test.
        vnd: Tiền tệ được seed sẵn.
        django_assert_num_queries: Fixture đo số SQL thực tế.
    """
    asset = Asset.objects.create(owner=user, name="QA asset", currency=vnd, purchase_date=date(2026, 12, 2))
    common = {
        "owner": user,
        "asset": asset,
        "currency": vnd,
        "service_center": "QA",
        "issue_description": "QA",
    }
    AssetWarrantyClaim.objects.create(**common, claim_code="old", submitted_date=date(2026, 11, 1))
    newest = AssetWarrantyClaim.objects.create(
        **common, claim_code="latest", submitted_date=date(2026, 12, 1)
    )
    AssetWarrantyClaim.objects.create(
        **common,
        claim_code="closed",
        submitted_date=date(2026, 12, 2),
        status=AssetWarrantyClaim.Status.COMPLETED,
    )
    AssetWarrantyClaim.objects.create(
        **common, claim_code="deleted", submitted_date=date(2026, 12, 2), deleted_at=timezone.now()
    )
    repository = AssetWarrantyClaimRepository()
    with django_assert_num_queries(1):
        claim = repository.find_latest_open_for_asset(asset.pk)
        assert claim is not None and claim.pk == newest.pk
