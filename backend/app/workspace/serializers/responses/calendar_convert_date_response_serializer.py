"""Kết quả chuyển đổi ngày âm/dương theo UTC+7."""

from rest_framework import serializers


class CalendarConvertDateResponseSerializer(serializers.Serializer):
    """Một cặp ngày đã được backend xác thực."""

    due_date = serializers.DateField()
    lunar_day = serializers.IntegerField()
    lunar_month = serializers.IntegerField()
    lunar_year = serializers.IntegerField()
    lunar_is_leap_month = serializers.BooleanField()
