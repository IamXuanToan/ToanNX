"""Kiểm tra thời điểm nhắc UTC+7 và khóa chống trùng, không gọi DB hay kênh gửi thật."""

from datetime import UTC, date, datetime, time, timedelta
from types import SimpleNamespace
from typing import Any
from unittest.mock import Mock

import pytest

from app.workspace.services.workspace_alerts_cache_service import WorkspaceAlertsCacheService
from app.workspace.services.workspace_cron_service import WorkspaceCronService


@pytest.fixture
def schedule() -> tuple[WorkspaceCronService, Mock, Mock, SimpleNamespace]:
    """Dữ liệu nhắc việc giả; giữ nguyên phép tính múi giờ và payload của service thật."""
    reminder = SimpleNamespace(
        pk="test-reminder",
        owner=SimpleNamespace(pk="owner"),
        title="Nhắc ngày rằm",
        description="",
        due_date=date(2026, 11, 30),
        due_time=time(8),
        notify_minutes_before=30,
        reminder_days_before=[3, 1],
        get_priority_display=lambda: "Trung bình",
    )
    repository = Mock()
    repository.list_all_pending_up_to.return_value = [reminder]
    alerts = Mock(spec=WorkspaceAlertsCacheService)
    alerts.reminder_schedule_key.side_effect = WorkspaceAlertsCacheService().reminder_schedule_key
    notifications = Mock()
    seen: set[str] = set()

    def notify(*_args: Any, **kwargs: Any) -> int:
        key = kwargs["dedup_key"]
        if key in seen:
            return 0
        seen.add(key)
        return 1

    notifications.notify.side_effect = notify
    service = WorkspaceCronService(
        reminder_repository=repository,
        alerts_cache_service=alerts,
        notification_service=notifications,
    )
    return service, notifications, alerts, reminder


def test_minutes_before_trigger_at_exact_utc7_boundary(schedule: Any) -> None:
    """08:00 UTC+7 nhắc trước 30 phút: chưa gửi 07:29:59, gửi đúng 07:30."""
    service, notifications, _, _ = schedule
    trigger = datetime(2026, 11, 30, 0, 30, tzinfo=UTC)
    assert service._process_due_reminders(trigger - timedelta(seconds=1)) == 0
    notifications.notify.assert_not_called()
    assert service._process_due_reminders(trigger) == 1
    assert service._process_due_reminders(trigger + timedelta(minutes=1)) == 0
    kwargs = notifications.notify.call_args.kwargs
    assert kwargs["kick"] is False
    assert kwargs["recipient"].pk == "owner"
    assert kwargs["payload"].title == "Nhắc việc: Nhắc ngày rằm"
    assert kwargs["payload"].params == {"title": "Nhắc ngày rằm"}


@pytest.mark.parametrize("days", [1, 3])
def test_days_before_uses_local_day_and_distinct_dedup(schedule: Any, days: int) -> None:
    """Mốc ngày tính theo UTC+7; chạy lặp lại không tạo thông báo mới cùng mốc."""
    service, notifications, _, reminder = schedule
    local_midnight = datetime(2026, 11, 30, 17, tzinfo=UTC) - timedelta(days=days + 1)
    assert service._process_due_reminders(local_midnight) == 1
    assert service._process_due_reminders(local_midnight + timedelta(hours=1)) == 0
    kwargs = notifications.notify.call_args.kwargs
    assert kwargs["dedup_key"] == f"rem_day:{reminder.pk}:2026-11-30:{days}"
    assert kwargs["payload"].title.startswith(f"Sắp đến hạn ({days} ngày)")


def test_all_day_defaults_to_0800_and_reschedule_changes_key(schedule: Any) -> None:
    """Không giờ dùng 08:00; đổi giờ hoặc phút nhắc tạo khóa lịch mới, không bị khóa cũ nuốt."""
    service, notifications, _, reminder = schedule
    reminder.due_time = None
    reminder.notify_minutes_before = 0
    now = datetime(2026, 11, 30, 1, tzinfo=UTC)
    assert service._process_due_reminders(now) == 1
    first_key = notifications.notify.call_args.kwargs["dedup_key"]
    reminder.due_time = time(9)
    assert service._process_due_reminders(now) == 0
    assert service._process_due_reminders(now + timedelta(hours=1)) == 1
    assert notifications.notify.call_args.kwargs["dedup_key"] != first_key


def test_non_matching_day_and_empty_pending_do_not_notify(schedule: Any) -> None:
    """Ngoài mốc nhắc và danh sách đã lọc hoàn thành/xóa không phát sinh thông báo."""
    service, notifications, _, reminder = schedule
    reminder.reminder_days_before = []
    assert service._process_due_reminders(datetime(2026, 11, 29, 2, tzinfo=UTC)) == 0
    service.reminder_repository.list_all_pending_up_to.return_value = []
    assert service._process_due_reminders(datetime(2026, 11, 30, 2, tzinfo=UTC)) == 0
    notifications.notify.assert_not_called()
