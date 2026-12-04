"""Kiểm thử cập nhật Nhắc việc: PATCH /api/v1/workspace/reminders/{id}."""

from datetime import date
from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.reminder import Reminder
from app.workspace.permissions.reminder_permission import ReminderPermission as P

pytestmark = pytest.mark.django_db


class TestReminderUpdateApi(BaseApiTestCase):
    """Hoàn thành nhắc việc lặp `MONTHLY` (ngày 31) tự sinh kỳ kế tiếp kẹp 28/02."""

    @pytest.mark.parametrize("recurrence", ["MONTHLY", "YEARLY"])
    def test_lunar_recurrence_includes_regular_and_leap_month(
        self, user: Any, login: Any, recurrence: str
    ) -> None:
        """Tháng 2 thường và tháng 2 nhuận năm 2023 đều có kỳ nhắc, không bị nhảy mất một lần."""
        reminder = Reminder.objects.create(
            owner=user,
            title="Nhắc ngày âm",
            due_date=date(2023, 2, 20),
            calendar_type="LUNAR",
            lunar_day=1,
            lunar_month=2,
            lunar_year=2023,
            recurrence=recurrence,
            lunar_leap_policy="LEAP_ONLY",
        )
        grant(user, P.UPDATE)
        api = login(user)
        self.assert_success(
            api.patch(f"/api/v1/workspace/reminders/{reminder.pk}", {"is_completed": True}, format="json")
        )
        leap = Reminder.objects.get(owner=user, is_completed=False)
        assert leap.due_date == date(2023, 3, 22)
        assert leap.lunar_is_leap_month is True
        self.assert_success(
            api.patch(f"/api/v1/workspace/reminders/{leap.pk}", {"is_completed": True}, format="json")
        )
        following = Reminder.objects.get(owner=user, is_completed=False)
        assert following.due_date == (date(2023, 4, 20) if recurrence == "MONTHLY" else date(2024, 3, 10))
        assert following.lunar_is_leap_month is False

    def test_lunar_monthly_keeps_original_day_and_is_idempotent(self, user: Any, login: Any) -> None:
        """Lặp ngày 30 vào tháng có 29 ngày không làm trôi ngày gốc sang 29 mãi mãi."""
        reminder = Reminder.objects.create(
            owner=user,
            title="Cúng cuối tháng",
            due_date=date(2025, 2, 27),
            calendar_type="LUNAR",
            lunar_day=30,
            lunar_month=1,
            lunar_year=2025,
            recurrence="MONTHLY",
        )
        grant(user, P.UPDATE)
        api = login(user)
        url = f"/api/v1/workspace/reminders/{reminder.pk}"
        self.assert_success(api.patch(url, {"is_completed": True}, format="json"))
        self.assert_success(api.patch(url, {"is_completed": True}, format="json"))
        pending = Reminder.objects.get(owner=user, is_completed=False)
        assert pending.due_date == date(2025, 3, 28)
        assert pending.lunar_day == 30
        self.assert_success(
            api.patch(f"/api/v1/workspace/reminders/{pending.pk}", {"is_completed": True}, format="json")
        )
        following = Reminder.objects.get(owner=user, is_completed=False)
        assert following.due_date == date(2025, 4, 27)
        assert following.lunar_day == 30

    def test_switch_to_solar_clears_lunar_fields(self, user: Any, login: Any) -> None:
        """Đổi về dương lịch xóa ngày âm cũ mà giữ đúng ngày dương đã nhập."""
        reminder = Reminder.objects.create(
            owner=user,
            title="Tết",
            due_date=date(2026, 2, 17),
            calendar_type="LUNAR",
            lunar_day=1,
            lunar_month=1,
            lunar_year=2026,
        )
        grant(user, P.UPDATE)
        data = self.assert_success(
            login(user).patch(
                f"/api/v1/workspace/reminders/{reminder.pk}",
                {"calendar_type": "SOLAR", "due_date": "2026-02-18"},
                format="json",
            )
        )
        assert data["lunar_day"] is None
        assert data["lunar_month"] is None
        assert data["lunar_year"] is None

    def test_complete_recurring_reminder_spawns_clamped_next_occurrence(self, user: Any, login: Any) -> None:
        rem = Reminder.objects.create(
            owner=user,
            title="Đóng tiền server",
            due_date=date(2026, 1, 31),
            recurrence=Reminder.Recurrence.MONTHLY,
            priority=Reminder.Priority.HIGH,
        )
        grant(user, P.UPDATE)
        res = login(user).patch(
            f"/api/v1/workspace/reminders/{rem.pk}", {"is_completed": True}, format="json"
        )
        data = self.assert_success(res)
        assert data["is_completed"] is True
        assert data["completed_at"] is not None

        next_rem = Reminder.objects.filter(owner=user, is_completed=False).first()
        assert next_rem is not None
        assert next_rem.due_date == date(2026, 2, 28)
