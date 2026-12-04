"""Phân loại Két sắt mẫu không ghi đè tùy chỉnh hoặc khôi phục mục đã xóa."""

from importlib import import_module
from types import SimpleNamespace
from typing import Any

import pytest
from django.apps import apps
from django.db import connection
from django.utils import timezone

from app.workspace.models.workspace_option import WorkspaceOption

pytestmark = pytest.mark.django_db


def test_seed_vault_catalog_preserves_customization_and_deleted_entries(user: Any) -> None:
    seed = import_module("app.workspace.migrations.0021_seed_vault_catalog").seed_vault_catalog
    existing = WorkspaceOption.objects.create(
        owner=user, kind="VAULT_CATEGORY", name="Máy chủ riêng", semantic_code="SERVER", is_active=False
    )
    deleted = WorkspaceOption.objects.create(
        owner=user, kind="VAULT_CATEGORY", name="Khác", semantic_code="OTHER", deleted_at=timezone.now()
    )
    seed(apps, SimpleNamespace(connection=connection))
    count = WorkspaceOption.objects.filter(kind="VAULT_CATEGORY").count()
    seed(apps, SimpleNamespace(connection=connection))
    assert WorkspaceOption.objects.filter(kind="VAULT_CATEGORY").count() == count == 6
    existing.refresh_from_db()
    assert existing.name == "Máy chủ riêng" and existing.is_active is False
    deleted.refresh_from_db()
    assert deleted.deleted_at is not None
    assert WorkspaceOption.objects.filter(kind="VAULT_CATEGORY", semantic_code="ACCOUNT").exists()
