"""Đọc trạng thái tin thử của đúng chat."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.decorators.require_permission import require_permission
from app.system.permissions.telegram_chat_permission import TelegramChatPermission as P
from app.system.serializers.responses.telegram_test_status_response_serializer import (
    TelegramTestStatusResponseSerializer,
)
from app.system.serializers.validates.telegram_test_status_validate_serializer import (
    TelegramTestStatusValidateSerializer,
)
from app.system.services.telegram_chat_service import TelegramChatService


class TelegramTestStatusView(CoreApiView):
    """Quyền action tương đương gửi thử, không cần quyền đọc toàn bộ delivery."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo TelegramTestStatusView và các phụ thuộc dùng trong nghiệp vụ.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.telegram_chat_service = TelegramChatService()

    @extend_schema(responses=TelegramTestStatusResponseSerializer)
    @require_permission(P.UPDATE, P.CREATE)
    @validate_request(TelegramTestStatusValidateSerializer)
    def get(self, request: Request, pk: Any, validated_data: dict[str, Any]) -> CoreResponse:
        """Tìm delivery trong phạm vi nơi nhận đã được phép truy cập.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            pk: Khóa chính bản ghi cần xử lý.
            validated_data: Dữ liệu đã qua serializer kiểm tra và chuẩn hóa.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua TelegramTestStatusResponseSerializer.
        """
        result = self.telegram_chat_service.test_status(
            self.get_actor(request), pk, validated_data["delivery_id"]
        )
        return CoreResponse(TelegramTestStatusResponseSerializer(result).data)
