"""Bộ lọc nhận enum và UUID danh mục trong cùng tập OR."""

from datetime import date
from typing import Any

import pytest

from app.core.exceptions.validation_error import ValidationError
from app.system.models.currency import Currency
from app.workspace.filters.asset_filter import AssetFilter
from app.workspace.models.asset import Asset
from app.workspace.models.workspace_option import WorkspaceOption

pytestmark = pytest.mark.django_db


def test_mixed_reference_and_legacy_filter(user: Any) -> None:
    vnd = Currency.objects.get(code="VND")
    category = WorkspaceOption.objects.create(
        owner=user, kind="ASSET_CATEGORY", name="Danh mục riêng", semantic_code="OTHER"
    )
    custom = Asset.objects.create(
        owner=user,
        name="Riêng",
        category="OTHER",
        category_ref=category,
        currency=vnd,
        purchase_date=date(2026, 1, 1),
    )
    legacy = Asset.objects.create(
        owner=user, name="Máy", category="LAPTOP", currency=vnd, purchase_date=date(2026, 1, 1)
    )
    Asset.objects.create(
        owner=user, name="Khác", category="OTHER", currency=vnd, purchase_date=date(2026, 1, 1)
    )
    filtered = AssetFilter(
        {"category": f"LAPTOP,{category.pk}"}, queryset=Asset.objects.filter(owner=user)
    ).qs
    assert set(filtered.values_list("pk", flat=True)) == {custom.pk, legacy.pk}
    with pytest.raises(ValidationError):
        _ = AssetFilter({"category": "INVALID"}, queryset=Asset.objects.all()).qs
