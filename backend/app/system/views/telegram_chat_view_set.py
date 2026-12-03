"""Nhóm Telegram nhận thông báo."""

from django.db.models import QuerySet
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view

from app.core.views.core_model_view_set import CoreModelViewSet
from app.system.models.telegram_chat import TelegramChat
from app.system.permissions.telegram_chat_permission import TelegramChatPermission as P
from app.system.serializers.responses.telegram_chat_response_serializer import TelegramChatResponseSerializer
from app.system.serializers.validates.telegram_chat_update_validate_serializer import (
    TelegramChatUpdateValidateSerializer,
)
from app.system.services.telegram_chat_service import TelegramChatService
from app.system.types.permission_rule import permission_rule


@extend_schema_view(
    list=extend_schema(
        parameters=[OpenApiParameter("mine", bool, description="Chỉ liên kết của chính mình.")]
    )
)
class TelegramChatViewSet(CoreModelViewSet[TelegramChat]):
    """Nhóm Telegram nhận thông báo."""

    service_class = TelegramChatService
    service: TelegramChatService
    ordering = ("-created_at",)
    ordering_fields = ("created_at",)
    list_serializer_class = TelegramChatResponseSerializer
    detail_serializer_class = TelegramChatResponseSerializer
    update_serializer_class = TelegramChatUpdateValidateSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]
    action_permissions = {
        "list": permission_rule(P.READ),
        "retrieve": permission_rule(P.READ),
        "partial_update": permission_rule(P.UPDATE),
        "destroy": permission_rule(P.DELETE),
    }

    def get_queryset(self) -> QuerySet[TelegramChat]:
        """Hồ sơ yêu cầu mine=true; trang vận hành vẫn giữ đầy đủ phạm vi manage_all.

        Returns:
            QuerySet TelegramChat theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.
        """
        if not getattr(self, "swagger_fake_view", False) and self.request.query_params.get("mine") == "true":
            return self.service.personal_queryset(self.get_actor(self.request))
        return super().get_queryset()
