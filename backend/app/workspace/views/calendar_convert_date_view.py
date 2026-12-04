"""Chuyển đổi ngày để form nhập lịch âm hiển thị ngay ngày dương tương ứng."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.constants.core_rate_limit_key import CoreRateLimitKey
from app.core.decorators.rate_limit import rate_limit
from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.decorators.require_permission import require_permission
from app.workspace.permissions.reminder_permission import ReminderPermission
from app.workspace.serializers.responses.calendar_convert_date_response_serializer import (
    CalendarConvertDateResponseSerializer,
)
from app.workspace.serializers.validates.calendar_convert_date_validate_serializer import (
    CalendarConvertDateValidateSerializer,
)
from app.workspace.services.lunar_calendar_service import LunarCalendarService


class CalendarConvertDateView(CoreApiView):
    """Tính toán thuần, không cần quyền sửa hoặc truy cập dữ liệu của người khác."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo dịch vụ lịch âm Việt Nam.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.lunar_calendar_service = LunarCalendarService()

    @extend_schema(responses=CalendarConvertDateResponseSerializer)
    @require_permission(ReminderPermission.READ, ReminderPermission.CREATE, ReminderPermission.UPDATE)
    @rate_limit(CoreRateLimitKey.PUBLIC_READ)
    @validate_request(CalendarConvertDateValidateSerializer)
    def get(self, request: Request, validated_data: dict[str, Any]) -> CoreResponse:
        """Trả cặp ngày âm/dương; lịch âm luôn tính theo giờ Việt Nam.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            validated_data: Dữ liệu đã qua serializer kiểm tra và chuẩn hóa.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua CalendarConvertDateResponseSerializer.
        """
        return CoreResponse(
            CalendarConvertDateResponseSerializer(self.lunar_calendar_service.convert(validated_data)).data
        )
