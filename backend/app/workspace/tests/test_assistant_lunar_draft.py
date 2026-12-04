"""Hồi quy chuỗi chat ngày âm: giữ nháp, nhận năm bằng số và hỏi cả phút/ngày nhắc trước."""

import json
from typing import Any
from unittest.mock import patch

import pytest

from app.system.tests.helpers.permission_helper import grant
from app.workspace.models.assistant_conversation import AssistantConversation
from app.workspace.models.reminder import Reminder
from app.workspace.permissions.assistant_permission import AssistantPermission
from app.workspace.permissions.reminder_permission import ReminderPermission
from app.workspace.services.assistant_service import AssistantService
from app.workspace.services.lunar_calendar_service import LunarCalendarService

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("day,month,title", [(24, 2, "Cúng ông nội"), (17, 1, "Cúng mệ nội")])
@pytest.mark.parametrize(
    "channel", [AssistantConversation.Channel.WEB, AssistantConversation.Channel.TELEGRAM_DM]
)
def test_lunar_draft_keeps_values_and_asks_both_offsets(
    user: Any, day: int, month: int, title: str, channel: str
) -> None:
    grant(user, AssistantPermission.CHAT, ReminderPermission.CREATE, ReminderPermission.READ)
    actor = type(user).objects.get(pk=user.pk)
    service = AssistantService()
    chat_context = {
        "channel": channel,
        "external_chat_id": "123" if channel != AssistantConversation.Channel.WEB else "",
    }
    response = {
        "ok": True,
        "model": "test",
        "tokens": 10,
        "message": {
            "content": "",
            "tool_calls": [
                {
                    "id": "c1",
                    "type": "function",
                    "function": {
                        "name": "create_quick_reminder",
                        "arguments": json.dumps(
                            {"title": title, "lunar_day": day, "lunar_month": month, "due_date": "2026-12-04"}
                        ),
                    },
                }
            ],
        },
    }
    with (
        patch.object(service.xkiro_client, "is_configured", return_value=True),
        patch.object(service.xkiro_client, "chat_completion", return_value=response) as llm,
    ):
        first = service.chat(actor, f"Nhắc việc ngày {day}/{month} âm lịch Việt Nam {title}", **chat_context)
        assert "Năm âm" in first["reply"]
        assert "Ngày đến hạn" not in first["reply"]
        # Nhập sai không mất tiêu đề, lịch và ngày/tháng đã có.
        invalid = service.chat(actor, "2200", **chat_context)
        assert "Năm âm" in invalid["reply"]
        year = service.chat(actor, "2027", **chat_context)
        assert "Nhắc lúc mấy giờ" in year["reply"]
        hour = service.chat(actor, "8h", **chat_context)
        assert "Nhắc trước" in hour["reply"]
        minutes = service.chat(actor, "Không nhắc trước (đúng giờ)", **chat_context)
        assert "Số ngày nhắc trước" in minutes["reply"]
        days = service.chat(actor, "Trước 3, 1 ngày", **chat_context)
        assert "Lặp lại" in days["reply"]
        final = service.chat(actor, "Hàng năm", **chat_context)
        assert not final["message"].is_error
        assert llm.call_count == 1
    reminder = Reminder.objects.get(owner=actor)
    assert (
        reminder.title,
        reminder.calendar_type,
        reminder.lunar_day,
        reminder.lunar_month,
        reminder.lunar_year,
    ) == (title, "LUNAR", day, month, 2027)
    assert reminder.due_date == LunarCalendarService().resolve_date(
        {"lunar_day": day, "lunar_month": month, "lunar_year": 2027}
    )
    assert reminder.due_time.hour == 8
    assert reminder.reminder_days_before == [3, 1]
    assert reminder.notify_minutes_before == 0
    assert reminder.recurrence == "YEARLY"


def test_short_time_answer_keeps_original_request_before_tool_call(user: Any) -> None:
    grant(user, AssistantPermission.CHAT, ReminderPermission.CREATE, ReminderPermission.READ)
    actor = type(user).objects.get(pk=user.pk)
    service = AssistantService()
    responses = [
        {"ok": True, "model": "test", "tokens": 1, "message": {"content": "Bạn muốn nhắc lúc mấy giờ?"}},
        {
            "ok": True,
            "model": "test",
            "tokens": 1,
            "message": {
                "content": "",
                "tool_calls": [
                    {
                        "id": "create",
                        "type": "function",
                        "function": {
                            "name": "create_quick_reminder",
                            "arguments": json.dumps(
                                {
                                    "title": "Cúng mệ nội",
                                    "lunar_day": 17,
                                    "lunar_month": 1,
                                    "lunar_year": 2027,
                                    "due_time": "08:00",
                                    "due_date": "2026-12-04",
                                }
                            ),
                        },
                    }
                ],
            },
        },
    ]
    with (
        patch.object(service.xkiro_client, "is_configured", return_value=True),
        patch.object(service.xkiro_client, "chat_completion", side_effect=responses) as llm,
    ):
        service.chat(actor, "Ngày 17 tháng 1 âm lịch cúng mệ nội, tạo cho tôi")
        after_time = service.chat(actor, "8h")
        assert "Năm âm" in after_time["reply"]
        assert "Bạn muốn nhắc việc gì" not in after_time["reply"]
        for answer in ["2027", "Không nhắc trước (đúng giờ)", "Không nhắc trước", "Hàng năm"]:
            result = service.chat(actor, answer)
        assert not result["message"].is_error
        assert llm.call_count == 2
    reminder = Reminder.objects.get(owner=actor)
    assert reminder.title == "Cúng mệ nội"
    assert (reminder.lunar_day, reminder.lunar_month, reminder.lunar_year) == (17, 1, 2027)
    assert reminder.due_time.hour == 8
