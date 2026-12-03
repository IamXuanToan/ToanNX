"""POST /system/notifications/{id}/read · POST /system/notifications/read-all."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.constants.notification_scope import NotificationScope
from app.system.decorators.require_permission import require_permission
from app.system.permissions.notification_permission import NotificationPermission
from app.system.serializers.responses.notification_response_serializer import NotificationResponseSerializer
from app.system.serializers.responses.notification_unread_count_response_serializer import (
    NotificationUnreadCountResponseSerializer,
)
from app.system.serializers.validates.notification_read_all_validate_serializer import (
    NotificationReadAllValidateSerializer,
)
from app.system.services.notification_service import NotificationService


class NotificationReadView(CoreApiView):
    """Đánh dấu đã đọc tất cả (theo tab); trả số chưa đọc mới."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.notification_service = NotificationService()

    @extend_schema(
        request=NotificationReadAllValidateSerializer, responses=NotificationUnreadCountResponseSerializer
    )
    @require_permission(NotificationPermission.READ)
    @validate_request(NotificationReadAllValidateSerializer)
    def post(self, request: Request, validated_data: dict[str, Any]) -> CoreResponse:
        """Đánh dấu rồi trả số chưa đọc.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            validated_data: Dữ liệu đã qua serializer kiểm tra và chuẩn hóa.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua NotificationUnreadCountResponseSerializer.
        """
        actor = self.get_actor(request)
        self.notification_service.mark_all_read(actor, validated_data.get("scope"))
        counts = self.notification_service.unread_counts(actor)
        return CoreResponse(NotificationUnreadCountResponseSerializer(self._counts(counts)).data)

    @staticmethod
    def _counts(counts: dict[str, int]) -> dict[str, int]:
        """Chuyển số đếm thông báo theo scope sang hai khóa personal và system.

        Args:
            counts: Các số đếm theo phạm vi dữ liệu.

        Returns:
            Dict kết quả gồm các khóa `personal`, `system`.
        """
        return {
            "personal": counts[NotificationScope.PERSONAL],
            "system": counts[NotificationScope.SYSTEM],
        }


class NotificationReadObjectView(CoreApiView):
    """Đánh dấu một thông báo đã đọc."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.notification_service = NotificationService()

    @extend_schema(request=None, responses=NotificationResponseSerializer)
    @require_permission(NotificationPermission.READ)
    def post(self, request: Request, pk: Any) -> CoreResponse:
        """Thông báo sau khi đánh dấu.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            pk: Khóa chính bản ghi cần xử lý.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua NotificationResponseSerializer.
        """
        notification = self.notification_service.mark_read(self.get_actor(request), pk)
        return CoreResponse(NotificationResponseSerializer(notification).data)
