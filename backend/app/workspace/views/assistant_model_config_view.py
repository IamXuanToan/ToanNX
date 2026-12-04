"""API danh mục model AI dành riêng Admin có quyền cấu hình chatbot."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.constants.core_rate_limit_key import CoreRateLimitKey
from app.core.decorators.rate_limit import rate_limit
from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.decorators.require_permission import require_permission
from app.workspace.permissions.assistant_config_permission import AssistantConfigPermission
from app.workspace.serializers.responses.assistant_model_config_response_serializer import (
    AssistantModelConfigResponseSerializer,
)
from app.workspace.serializers.validates.assistant_model_config_validate_serializer import (
    AssistantModelConfigValidateSerializer,
)
from app.workspace.services.assistant_model_service import AssistantModelService


class AssistantModelConfigView(CoreApiView):
    """Đọc catalog đã lưu, đồng bộ chủ động và cập nhật routing có kiểm quyền."""

    def __init__(self, **kwargs: Any) -> None:
        """Khai báo service quản lý catalog.

        Args:
            **kwargs: Tùy chọn khởi tạo APIView.
        """
        super().__init__(**kwargs)
        self.model_service = AssistantModelService()

    @extend_schema(responses=AssistantModelConfigResponseSerializer)
    @require_permission(AssistantConfigPermission.READ)
    def get(self, request: Request) -> CoreResponse:
        """Đọc danh mục từ DB, không phát sinh gọi provider.

        Args:
            request: Request đã xác thực và kiểm quyền đọc cấu hình.

        Returns:
            Catalog và routing hiện tại theo envelope chuẩn.
        """
        return CoreResponse(AssistantModelConfigResponseSerializer(self.model_service.get_config()).data)

    @extend_schema(request=None, responses=AssistantModelConfigResponseSerializer)
    @require_permission(AssistantConfigPermission.UPDATE)
    @rate_limit(CoreRateLimitKey.DEFAULT_WRITE)
    def post(self, request: Request) -> CoreResponse:
        """Đồng bộ danh mục với API key hệ thống, không đổi model đang chọn.

        Args:
            request: Request đã xác thực quyền chỉnh cấu hình.

        Returns:
            Catalog mới sau khi ghi DB thành công.
        """
        return CoreResponse(
            AssistantModelConfigResponseSerializer(self.model_service.sync(self.get_actor(request))).data
        )

    @extend_schema(
        request=AssistantModelConfigValidateSerializer, responses=AssistantModelConfigResponseSerializer
    )
    @require_permission(AssistantConfigPermission.UPDATE)
    @rate_limit(CoreRateLimitKey.DEFAULT_WRITE)
    @validate_request(AssistantModelConfigValidateSerializer)
    def patch(self, request: Request, validated_data: dict[str, Any]) -> CoreResponse:
        """Lưu model chính và dự phòng sau kiểm tra khả dụng/gói/tool.

        Args:
            request: Request đã xác thực quyền chỉnh cấu hình.
            validated_data: Chuỗi model và giới hạn gói đã kiểm kiểu.

        Returns:
            Cấu hình model đã lưu.
        """
        return CoreResponse(
            AssistantModelConfigResponseSerializer(
                self.model_service.update(self.get_actor(request), validated_data)
            ).data
        )
