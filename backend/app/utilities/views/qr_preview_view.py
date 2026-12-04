"""API xem trước mã QR: POST /utilities/qr-codes/preview (không ghi DB)."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.decorators.rate_limit import rate_limit
from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.decorators.require_permission import require_permission
from app.utilities.constants.utilities_rate_limit_key import UtilitiesRateLimitKey
from app.utilities.permissions.qr_code_permission import QrCodePermission
from app.utilities.serializers.responses.qr_preview_response_serializer import (
    QrPreviewResponseSerializer,
)
from app.utilities.serializers.validates.qr_preview_validate_serializer import (
    QrPreviewValidateSerializer,
)
from app.utilities.services.qr_code_service import QrCodeService


class QrPreviewView(CoreApiView):
    """Payload + SVG để form hiển thị trực tiếp khi gõ."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.qr_code_service = QrCodeService()

    @extend_schema(responses=QrPreviewResponseSerializer)
    @require_permission(QrCodePermission.CREATE, QrCodePermission.UPDATE)
    @rate_limit(UtilitiesRateLimitKey.QR_CODE_PREVIEW)
    @validate_request(QrPreviewValidateSerializer)
    def post(self, request: Request, validated_data: dict[str, Any]) -> CoreResponse:
        """Xem trước mã QR.

        Args:
            request: Request.
            validated_data: `qr_type`, `content`, `design` đã validate.

        Returns:
            Payload và SVG data URL.
        """
        preview = self.qr_code_service.preview(
            self.get_actor(request),
            validated_data["qr_type"],
            validated_data["content"],
            validated_data["design"],
            validated_data.get("logo_id"),
        )
        return CoreResponse(QrPreviewResponseSerializer(preview).data)
