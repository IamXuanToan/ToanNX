"""Kiểm tra mẫu nhãn lưu DB và không hồi sinh nhãn đã sửa/xóa."""

from importlib import import_module
from types import SimpleNamespace
from typing import Any

import pytest
from django.apps import apps
from django.db import connection
from django.utils import timezone

from app.workspace.models.workspace_option import WorkspaceOption

pytestmark = pytest.mark.django_db


def test_seed_badges_preserves_changes(user: Any) -> None:
    """Seed có user tạo đúng bảy mẫu, lần sau giữ tên và trạng thái xóa."""
    seed = import_module("app.workspace.migrations.0022_page_badge_catalog").seed_page_badges
    editor = SimpleNamespace(connection=connection)
    seed(apps, editor)
    entries = WorkspaceOption.objects.filter(kind="PAGE_BADGE").order_by("sort_order")
    assert entries.count() == 7
    first, second = list(entries[:2])
    assert first.name == "Khuyên dùng"
    first.name = "Nhãn đã tùy chỉnh"
    first.save(update_fields=["name"])
    second.deleted_at = timezone.now()
    second.save(update_fields=["deleted_at"])
    seed(apps, editor)
    assert WorkspaceOption.objects.filter(kind="PAGE_BADGE").count() == 7
    first.refresh_from_db()
    second.refresh_from_db()
    assert first.name == "Nhãn đã tùy chỉnh"
    assert second.deleted_at is not None
