"""Kiểm thử cập nhật Phiếu Bảo hành: PATCH /api/v1/workspace/warranty-claims/{id}."""

from datetime import date
from typing import Any

import pytest

from app.core.constants.validation_details import VALIDATION_FIELD_CODES_KEY
from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.attachment import Attachment
from app.system.permissions.attachment_permission import AttachmentPermission
from app.system.tests.helpers.permission_helper import grant
from app.workspace.constants.workspace_error_code import WorkspaceErrorCode
from app.workspace.models.asset import Asset
from app.workspace.models.asset_warranty_claim import AssetWarrantyClaim
from app.workspace.permissions.asset_warranty_claim_permission import (
    AssetWarrantyClaimPermission as P,
)

pytestmark = pytest.mark.django_db


def test_return_before_submission_keeps_legacy_code_and_field_metadata(
    user: Any, login: Any, vnd: Any
) -> None:
    """Ngày trả sai không ghi phiếu; metadata dịch field không thay contract lỗi cũ.

    Args:
        user: Chủ phiếu có quyền sửa.
        login: Helper client xác thực.
        vnd: Tiền tệ gốc của thiết bị và phiếu.
    """
    asset = Asset.objects.create(owner=user, name="QA dates", currency=vnd, purchase_date=date(2026, 12, 2))
    claim = AssetWarrantyClaim.objects.create(
        owner=user,
        asset=asset,
        currency=vnd,
        claim_code="QA-dates",
        submitted_date=date(2026, 12, 2),
        service_center="QA",
        issue_description="QA",
    )
    grant(user, P.UPDATE)
    response = login(user).patch(
        f"/api/v1/workspace/warranty-claims/{claim.pk}",
        {"returned_date": "2026-12-01"},
        format="json",
    )
    error = response.json()["error"]
    assert response.status_code == 400 and error["code"] == "VALIDATION_ERROR"
    assert error["details"]["returned_date"] == ["Ngày nhận lại phải lớn hơn hoặc bằng ngày gửi."]
    assert error["details"][VALIDATION_FIELD_CODES_KEY] == {
        "returned_date": WorkspaceErrorCode.CLAIM_RETURN_BEFORE_SUBMISSION,
    }
    claim.refresh_from_db()
    assert claim.returned_date is None


def test_private_attachment_relation_can_replace_and_clear(user: Any, login: Any, vnd: Any) -> None:
    """Ghi quan hệ file qua repository vẫn thay/gỡ được chứng từ riêng tư của chính caller.

    Args:
        user: Chủ thiết bị, phiếu và file test.
        login: Helper client xác thực.
        vnd: Tiền tệ gốc đã seed.
    """
    asset = Asset.objects.create(
        owner=user, name="QA attachments", currency=vnd, purchase_date=date(2026, 12, 2)
    )
    claim = AssetWarrantyClaim.objects.create(
        owner=user,
        asset=asset,
        currency=vnd,
        claim_code="QA-files",
        submitted_date=date(2026, 12, 2),
        service_center="QA",
        issue_description="QA",
    )
    common = {
        "created_by": user,
        "content_type": "application/pdf",
        "size": 10,
        "visibility": Attachment.Visibility.PRIVATE,
        "file": "private/qa-test.pdf",
    }
    old = Attachment.objects.create(original_name="old.pdf", **common)
    new = Attachment.objects.create(original_name="new.pdf", **common)
    claim.attachments.set([old])
    grant(user, P.UPDATE, AttachmentPermission.FILE_READ, AttachmentPermission.FILE_UPDATE)
    api = login(user)
    url = f"/api/v1/workspace/warranty-claims/{claim.pk}"
    response = api.patch(url, {"attachment_ids": [str(new.pk)]}, format="json")
    assert response.status_code == 200 and [
        file["id"] for file in response.json()["data"]["attachments"]
    ] == [str(new.pk)]
    cleared = api.patch(url, {"attachment_ids": []}, format="json")
    assert cleared.status_code == 200 and cleared.json()["data"]["attachments"] == []


def test_update_overflow_keeps_claim_and_parent_status(user: Any, login: Any, vnd: Any, usd: Any) -> None:
    """PATCH vượt cột không ghi dở phiếu và không đồng bộ sai thiết bị cha.

    Args:
        user: Chủ phiếu có quyền sửa.
        login: Helper client xác thực.
        vnd: Tiền tệ gốc của thiết bị và phiếu cũ.
        usd: Tiền tệ mới cần quy đổi.
    """
    asset = Asset.objects.create(
        owner=user,
        name="QA asset",
        currency=vnd,
        purchase_date=date(2026, 12, 2),
        status=Asset.Status.IN_WARRANTY,
    )
    claim = AssetWarrantyClaim.objects.create(
        owner=user,
        asset=asset,
        currency=vnd,
        claim_code="QA-overflow",
        submitted_date=date(2026, 12, 2),
        service_center="QA",
        issue_description="QA",
    )
    grant(user, P.UPDATE)
    response = login(user).patch(
        f"/api/v1/workspace/warranty-claims/{claim.pk}",
        {
            "status": "COMPLETED",
            "currency_id": str(usd.pk),
            "cost": "999999999999.99",
            "exchange_rate": "1000001",
        },
        format="json",
    )
    assert response.status_code == 400 and "cost" in response.json()["error"]["details"]
    asset.refresh_from_db()
    claim.refresh_from_db()
    assert asset.status == Asset.Status.IN_WARRANTY and claim.status == AssetWarrantyClaim.Status.SUBMITTED
    assert claim.currency_id == vnd.pk


class TestWarrantyClaimUpdateApi(BaseApiTestCase):
    """Đóng phiếu `COMPLETED` tự trả Asset về `IN_USE` và tính `part_warranty_end_date`."""

    def test_complete_claim_reverts_asset_and_calculates_part_warranty(
        self, user: Any, login: Any, vnd: Any
    ) -> None:
        """Đóng phiếu hoàn trả trạng thái thiết bị và tính hạn linh kiện qua tháng ngắn.

        Args:
            user: Người dùng test được cấp riêng quyền của luồng đang kiểm.
            login: Helper tạo client đã đăng nhập bằng endpoint thật trong test.
            vnd: Tiền tệ VNĐ đã seed trong PostgreSQL test local.
        """
        asset = Asset.objects.create(
            owner=user,
            name="Laptop",
            status=Asset.Status.IN_WARRANTY,
            purchase_date=date(2026, 1, 1),
            currency=vnd,
        )
        claim = AssetWarrantyClaim.objects.create(
            owner=user,
            asset=asset,
            claim_code="BH-202611-001",
            status=AssetWarrantyClaim.Status.SUBMITTED,
            submitted_date=date(2026, 11, 1),
            service_center="TTBH",
            issue_description="Mất nguồn",
            currency=vnd,
        )
        grant(user, P.UPDATE)
        api = login(user)

        res = api.patch(
            f"/api/v1/workspace/warranty-claims/{claim.pk}",
            {
                "status": "COMPLETED",
                "returned_date": "2026-11-30",
                "part_warranty_months": 3,
                "resolution_notes": "Thay mainboard mới",
                "is_covered_by_warranty": True,
            },
            format="json",
        )
        data = self.assert_success(res)
        assert data["status"] == "COMPLETED"
        assert data["part_warranty_end_date"] == "2027-02-28"
        asset.refresh_from_db()
        assert asset.status == Asset.Status.IN_USE
