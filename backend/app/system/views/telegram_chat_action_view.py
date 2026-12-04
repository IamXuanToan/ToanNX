"""POST /system/telegram-chats/register (tạo mã) · POST /system/telegram-chats/{id}/{verify|test}."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.decorators.rate_limit import rate_limit
from app.core.decorators.validate_request import validate_request
from app.core.exceptions.not_found_error import NotFoundError
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.constants.system_rate_limit_key import SystemRateLimitKey
from app.system.decorators.require_permission import require_permission
from app.system.permissions.telegram_chat_permission import TelegramChatPermission
from app.system.serializers.responses.telegram_chat_response_serializer import TelegramChatResponseSerializer
from app.system.serializers.responses.telegram_registration_response_serializer import (
    TelegramRegistrationResponseSerializer,
)
from app.system.serializers.responses.telegram_test_response_serializer import TelegramTestResponseSerializer
from app.system.serializers.validates.telegram_registration_validate_serializer import (
    TelegramRegistrationValidateSerializer,
)
from app.system.serializers.validates.telegram_test_validate_serializer import TelegramTestValidateSerializer
from app.system.services.telegram_chat_service import TelegramChatService

ACTIONS = ("verify", "test")


class TelegramChatActionView(CoreApiView):
    """Tạo mã đăng ký với Bot chung toàn hệ thống."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.telegram_chat_service = TelegramChatService()

    @extend_schema(
        request=TelegramRegistrationValidateSerializer, responses=TelegramRegistrationResponseSerializer
    )
    @require_permission(TelegramChatPermission.CREATE)
    @rate_limit(SystemRateLimitKey.TELEGRAM_CALL)
    @validate_request(TelegramRegistrationValidateSerializer)
    def post(self, request: Request, validated_data: dict[str, Any]) -> CoreResponse:
        """Mã + link.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            validated_data: Dữ liệu đã qua serializer kiểm tra và chuẩn hóa.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua TelegramRegistrationResponseSerializer.
        """
        data = self.telegram_chat_service.start_registration(self.get_actor(request), validated_data["kind"])
        return CoreResponse(TelegramRegistrationResponseSerializer(data).data, status=201)


class TelegramChatActionObjectView(CoreApiView):
    """Xác minh hoặc gửi thử."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.telegram_chat_service = TelegramChatService()

    @extend_schema(responses=TelegramTestResponseSerializer)
    @require_permission(TelegramChatPermission.UPDATE, TelegramChatPermission.CREATE)
    @rate_limit(SystemRateLimitKey.TELEGRAM_CALL)
    @validate_request(TelegramTestValidateSerializer)
    def post(self, request: Request, pk: Any, action: str, validated_data: dict[str, Any]) -> CoreResponse:
        """`verify` hoặc `test`.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            pk: Khóa chính bản ghi cần xử lý.
            action: Tên thao tác cần đối chiếu quyền hoặc gửi tới công cụ.
            validated_data: Dữ liệu đã qua serializer kiểm tra và chuẩn hóa.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua TelegramChatResponseSerializer.

        Raises:
            NotFoundError: Không tìm thấy bản ghi trong phạm vi dữ liệu được phép.
        """
        if action not in ACTIONS:
            raise NotFoundError()
        actor = self.get_actor(request)
        if action == "verify":
            return CoreResponse(
                TelegramChatResponseSerializer(self.telegram_chat_service.verify(actor, pk)).data
            )
        result = self.telegram_chat_service.send_test(actor, pk, validated_data.get("idempotency_key"))
        data = dict(TelegramChatResponseSerializer(result["chat"]).data)
        data.update(delivery_id=str(result["delivery_id"]), delivery_status=result["delivery_status"])
        return CoreResponse(data)
