"""Thay thế danh mục có kiểm quyền tài nguyên và rollback toàn bộ khi sai."""

from datetime import date
from typing import Any

import pytest

from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.asset import Asset
from app.workspace.models.workspace_option import WorkspaceOption
from app.workspace.permissions.asset_permission import AssetPermission
from app.workspace.permissions.workspace_option_permission import WorkspaceOptionPermission as P

pytestmark = pytest.mark.django_db


def test_shared_catalog_replace_does_not_grant_access_to_other_users_assets(
    user: Any, login: Any, vnd: Any
) -> None:
    """Quyền danh mục dùng chung không cho sửa tài sản của người khác khi thay thế."""
    old = WorkspaceOption.objects.create(owner=user, kind="ASSET_BRAND", name="Nguồn chung")
    target = WorkspaceOption.objects.create(owner=user, kind="ASSET_BRAND", name="Đích chung")
    asset = Asset.objects.create(
        owner=UserFactory(),
        name="Thiết bị riêng",
        purchase_date=date(2026, 1, 1),
        currency=vnd,
        brand="Nguồn chung",
        brand_ref=old,
    )
    grant(user, P.UPDATE, P.DELETE, AssetPermission.UPDATE)
    response = login(user).post(
        f"/api/v1/workspace/workspace-options/{old.pk}/replace",
        {"replacement_id": str(target.pk)},
        format="json",
    )
    assert response.status_code == 404
    asset.refresh_from_db()
    old.refresh_from_db()
    assert asset.brand_ref_id == old.pk
    assert old.deleted_at is None


def test_replace_checks_parent_permission_and_semantics(user: Any, login: Any, vnd: Any, client: Any) -> None:
    """Quyền danh mục không tự cấp quyền sửa thiết bị; thành công đồng bộ FK và mã nền."""
    old = WorkspaceOption.objects.create(
        owner=user, kind="ASSET_STATUS", name="Đang làm việc", semantic_code="IN_USE"
    )
    target = WorkspaceOption.objects.create(
        owner=user, kind="ASSET_STATUS", name="Thanh lý", semantic_code="SOLD"
    )
    asset = Asset.objects.create(
        owner=user, name="Máy", purchase_date=date(2026, 1, 1), currency=vnd, status_ref=old
    )
    url = f"/api/v1/workspace/workspace-options/{old.pk}/replace"
    payload = {"replacement_id": str(target.pk)}
    assert client.post(url, payload, format="json").status_code == 401
    assert login(user).post(url, payload, format="json").status_code == 403
    grant(user, P.UPDATE, P.DELETE)
    assert login(user).post(url, payload, format="json").status_code == 403
    asset.refresh_from_db()
    old.refresh_from_db()
    assert asset.status_ref_id == old.pk and old.deleted_at is None
    grant(user, AssetPermission.UPDATE)
    response = login(user).post(url, payload, format="json")
    assert response.status_code == 200, response.content
    assert response.json()["data"]["count"] == 1
    asset.refresh_from_db()
    old.refresh_from_db()
    assert asset.status == "SOLD" and asset.status_ref_id == target.pk
    assert old.deleted_at is not None


def test_replacement_must_match_kind_and_owner(user: Any, login: Any) -> None:
    """Thay nhầm nhóm không làm mất danh mục nguồn."""
    old = WorkspaceOption.objects.create(owner=user, kind="ASSET_BRAND", name="Hãng")
    wrong = WorkspaceOption.objects.create(
        owner=user, kind="ASSET_CATEGORY", name="Khác", semantic_code="OTHER"
    )
    grant(user, P.UPDATE, P.DELETE)
    url = f"/api/v1/workspace/workspace-options/{old.pk}/replace"
    assert login(user).post(url, {"replacement_id": str(wrong.pk)}, format="json").status_code == 400
    old.refresh_from_db()
    assert old.deleted_at is None
