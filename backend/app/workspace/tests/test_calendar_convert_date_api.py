"""API chuyển đổi ngày kiểm tra đầu vào và quyền trước khi tính."""

from typing import Any

import pytest

from app.system.tests.helpers.permission_helper import grant
from app.workspace.permissions.reminder_permission import ReminderPermission

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/calendar/convert-date"


def test_convert_lunar_and_solar_dates(user: Any, login: Any) -> None:
    """Người chỉ có quyền tạo vẫn xem được ngày dương tương ứng khi nhập âm lịch."""
    grant(user, ReminderPermission.CREATE)
    api = login(user)
    response = api.get(URL, {"calendar_type": "LUNAR", "lunar_day": 1, "lunar_month": 1, "lunar_year": 2026})
    assert response.status_code == 200
    assert response.json()["data"]["due_date"] == "2026-02-17"
    response = api.get(URL, {"calendar_type": "SOLAR", "due_date": "2026-02-17"})
    assert response.status_code == 200
    assert response.json()["data"]["lunar_day"] == 1


def test_permission_and_validation(user: Any, client: Any, login: Any) -> None:
    """401, 403 và ngày âm không hợp lệ không bị bỏ qua."""
    assert client.get(URL).status_code == 401
    assert login(user).get(URL).status_code == 403
    grant(user, ReminderPermission.UPDATE)
    api = login(user)
    assert api.get(URL, {"calendar_type": "LUNAR"}).status_code == 400
    assert (
        api.get(
            URL,
            {
                "calendar_type": "LUNAR",
                "lunar_day": 1,
                "lunar_month": 2,
                "lunar_year": 2024,
                "lunar_is_leap_month": True,
            },
        ).status_code
        == 400
    )


def test_monthly_full_moon_without_month_year_or_leap_choice(user: Any, login: Any) -> None:
    """Form chỉ cần ngày 15; API tự tìm rằm tháng nhuận sau kỳ thường đã qua."""
    grant(user, ReminderPermission.CREATE)
    response = login(user).get(
        URL,
        {"calendar_type": "LUNAR", "lunar_day": 15, "recurrence": "MONTHLY", "due_date": "2023-03-07"},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["due_date"] == "2023-04-05"
    assert data["lunar_month"] == 2
    assert data["lunar_year"] == 2023
    assert data["lunar_is_leap_month"] is True
