"""GET /system/notifications/unread-count: số chưa đọc theo tab (FE gọi định kỳ khi không có push)."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.constants.notification_scope import NotificationScope
from app.system.decorators.require_permission import require_permission
from app.system.permissions.notification_permission import NotificationPermission
from app.system.serializers.responses.notification_unread_count_response_serializer import (
    NotificationUnreadCountResponseSerializer,
)
from app.system.services.notification_service import NotificationService


class NotificationUnreadCountView(CoreApiView):
    """Một truy vấn theo index chuông."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.notification_service = NotificationService()

    @extend_schema(responses=NotificationUnreadCountResponseSerializer)
    @require_permission(NotificationPermission.READ)
    def get(self, request: Request) -> CoreResponse:
        """Đọc số thông báo chưa đọc theo phạm vi cá nhân và hệ thống.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua NotificationUnreadCountResponseSerializer.
        """
        counts = self.notification_service.unread_counts(self.get_actor(request))
        data = {
            "personal": counts[NotificationScope.PERSONAL],
            "system": counts[NotificationScope.SYSTEM],
        }
        return CoreResponse(NotificationUnreadCountResponseSerializer(data).data)
