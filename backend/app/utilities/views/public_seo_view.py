"""API metadata public, không xác thực và không ghi lượt truy cập."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request

from app.core.constants.core_rate_limit_key import CoreRateLimitKey
from app.core.decorators.rate_limit import rate_limit
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.utilities.serializers.responses.public_seo_response_serializer import PublicSeoResponseSerializer
from app.utilities.services.public_seo_service import PublicSeoService


class PublicSeoView(CoreApiView):
    """Chỉ trả metadata đã công khai, bỏ qua mọi cookie đăng nhập."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service metadata.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.public_seo_service = PublicSeoService()

    @extend_schema(responses=PublicSeoResponseSerializer)
    @rate_limit(CoreRateLimitKey.PUBLIC_READ)
    def get(self, request: Request, kind: str, slug: str, segment: str = "") -> CoreResponse:
        """Đọc metadata không có nội dung trang, URL đích hoặc dữ liệu owner.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            kind: Loại tài nguyên hoặc biến thể nội dung cần xử lý.
            slug: Slug công khai của tài nguyên cần tra cứu.
            segment: Đoạn đường dẫn giữa của URL trang tùy chỉnh. Mặc định ''.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua PublicSeoResponseSerializer.
        """
        data = self.public_seo_service.metadata(kind, slug, segment)
        response = CoreResponse(PublicSeoResponseSerializer(data).data)
        response["Cache-Control"] = "public, max-age=0, must-revalidate"
        return response
