"""Danh mục thiết bị mẫu lưu DB, chạy lại không ghi đè hoặc khôi phục mục người dùng đã xóa."""

from importlib import import_module
from types import SimpleNamespace
from typing import Any

import pytest
from django.apps import apps
from django.db import connection
from django.utils import timezone

from app.workspace.models.workspace_option import WorkspaceOption

pytestmark = pytest.mark.django_db


def test_seed_asset_catalogs_preserves_customization_and_deleted_entries(user: Any) -> None:
    seed = import_module("app.workspace.migrations.0020_seed_asset_catalogs").seed_asset_catalogs
    existing = WorkspaceOption.objects.create(
        owner=user,
        kind="ASSET_CATEGORY",
        name="Điện thoại đã sửa tên",
        semantic_code="PHONE",
        is_active=False,
    )
    deleted = WorkspaceOption.objects.create(
        owner=user,
        kind="ASSET_STATUS",
        name="Đã bán",
        semantic_code="SOLD",
        deleted_at=timezone.now(),
    )
    seed(apps, SimpleNamespace(connection=connection))
    count = WorkspaceOption.objects.filter(kind__startswith="ASSET_").count()
    seed(apps, SimpleNamespace(connection=connection))
    assert WorkspaceOption.objects.filter(kind__startswith="ASSET_").count() == count
    existing.refresh_from_db()
    assert existing.name == "Điện thoại đã sửa tên" and existing.is_active is False
    assert WorkspaceOption.objects.filter(kind="ASSET_STATUS", semantic_code="SOLD").count() == 1
    deleted.refresh_from_db()
    assert deleted.deleted_at is not None
    assert WorkspaceOption.objects.filter(kind="ASSET_WARRANTY_TYPE", semantic_code="MANUFACTURER").exists()
