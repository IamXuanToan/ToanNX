"""Backfill chỉ tạo danh mục đang dùng và chạy lại không nhân đôi."""

import importlib
from datetime import date
from typing import Any

import pytest
from django.apps import apps
from django.db import connection

from app.workspace.models.asset import Asset
from app.workspace.models.workspace_option import WorkspaceOption

pytestmark = pytest.mark.django_db


def test_workspace_backfill_idempotent(user: Any, vnd: Any) -> None:
    asset = Asset.objects.create(
        owner=user, name="Máy", brand="Hãng riêng", purchase_date=date(2026, 1, 1), currency=vnd
    )
    migrate = importlib.import_module(
        "app.workspace.migrations.0014_backfill_personal_lookups"
    ).backfill_lookups
    with connection.schema_editor() as editor:
        migrate(apps, editor)
        first = WorkspaceOption.objects.filter(owner=user).count()
        migrate(apps, editor)
    asset.refresh_from_db()
    assert asset.brand_ref is not None and asset.brand_ref.name == "Hãng riêng"
    assert asset.category_ref is not None and asset.status_ref is not None
    assert WorkspaceOption.objects.filter(owner=user).count() == first
