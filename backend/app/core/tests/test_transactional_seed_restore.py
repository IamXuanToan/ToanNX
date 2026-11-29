"""Hồi quy: test `transaction=True` flush DB không được làm mất dữ liệu seed từ data migration.

Trước đây flush xóa sạch cấu hình, chủ đề nhắc việc hệ thống... khiến các test sau (và DB `--reuse-db` của lần
chạy kế tiếp) fail. `conftest.py` nay nạp lại snapshot seed sau mỗi test transactional.
"""

from typing import Any

import pytest

from app.core.tests.helpers import seed_data_snapshot
from app.system.models.currency import Currency
from app.system.models.setting import Setting
from app.workspace.models.reminder_topic import ReminderTopic

# Mỗi mốc đến từ một data migration khác nhau (system 0007/0010, workspace 0004/0009).
SEED_SETTING_KEYS = ("auth_google_enabled", "workspace_assistant_config")


def assert_seed_present() -> None:
    """Dữ liệu seed tiêu biểu của các data migration đều có mặt."""
    keys = set(Setting._base_manager.filter(key__in=SEED_SETTING_KEYS).values_list("key", flat=True))
    assert keys == set(SEED_SETTING_KEYS)
    assert Currency._base_manager.exists()
    assert ReminderTopic._base_manager.filter(is_system=True).exists()


@pytest.mark.django_db(transaction=True)
def test_transactional_test_starts_with_seed(request: pytest.FixtureRequest) -> None:
    """Test transactional đầu tiên thấy đủ seed; khi kết thúc pytest-django sẽ flush toàn bộ bảng."""
    assert seed_data_snapshot.uses_transactional_db(request.node)
    assert_seed_present()


@pytest.mark.django_db(transaction=True)
def test_seed_restored_after_previous_transactional_flush() -> None:
    """Test transactional kế tiếp vẫn còn đủ seed vì snapshot được nạp lại sau flush của test trước."""
    assert_seed_present()


@pytest.mark.django_db
def test_regular_db_test_is_not_transactional(request: pytest.FixtureRequest) -> None:
    """Test DB thường chạy trong transaction rollback, không cần nạp lại seed."""
    assert not seed_data_snapshot.uses_transactional_db(request.node)
    assert_seed_present()


@pytest.mark.django_db
def test_restore_refuses_non_test_database(monkeypatch: Any) -> None:
    """Không bao giờ flush khi kết nối không trỏ vào DB test (chặn xóa nhầm DB dev)."""
    monkeypatch.setattr(seed_data_snapshot, "get_test_db_name", lambda alias="default": "not_the_test_db")

    with pytest.raises(RuntimeError):
        seed_data_snapshot.restore_seed_data("[]")

    assert_seed_present()
