"""Đầu vào chuyển đổi ngày âm/dương, không ghi dữ liệu."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer
from app.workspace.models.reminder import Reminder


class CalendarConvertDateValidateSerializer(CoreValidateSerializer):
    """Chọn loại lịch nguồn và nhập các trường tương ứng."""

    calendar_type = serializers.ChoiceField(choices=Reminder.CalendarType.choices)
    due_date = serializers.DateField(required=False)
    lunar_day = serializers.IntegerField(min_value=1, max_value=30, required=False)
    lunar_month = serializers.IntegerField(min_value=1, max_value=12, required=False)
    lunar_year = serializers.IntegerField(min_value=1900, max_value=2100, required=False)
    lunar_is_leap_month = serializers.BooleanField(default=False)
    recurrence = serializers.ChoiceField(
        choices=Reminder.Recurrence.choices, required=False, default=Reminder.Recurrence.NONE
    )
    lunar_missing_day_policy = serializers.ChoiceField(
        choices=Reminder.MissingDayPolicy.choices, required=False, default=Reminder.MissingDayPolicy.LAST_DAY
    )
    lunar_leap_policy = serializers.ChoiceField(
        choices=Reminder.LeapPolicy.choices, required=False, default=Reminder.LeapPolicy.LEAP_ONLY
    )
