"""Sitemap XML công khai, phân phần để giới hạn bộ nhớ."""

from typing import Any

from django.http import HttpResponse
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request

from app.core.constants.core_rate_limit_key import CoreRateLimitKey
from app.core.decorators.rate_limit import rate_limit
from app.core.views.core_api_view import CoreApiView
from app.utilities.services.public_seo_service import PublicSeoService


class PublicSitemapView(CoreApiView):
    """Cung cấp sitemap từ nguồn dữ liệu công khai có cache."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.public_seo_service = PublicSeoService()

    @extend_schema(responses={(200, "application/xml"): str})
    @rate_limit(CoreRateLimitKey.PUBLIC_READ)
    def get(self, request: Request, kind: str = "index", page: int = 1) -> HttpResponse:
        """XML index hoặc phần URL, không chứa liên kết riêng tư/khóa/hết hạn.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            kind: Loại tài nguyên hoặc biến thể nội dung cần xử lý. Mặc định 'index'.
            page: Trang dữ liệu hoặc bản ghi trang tùy chỉnh đang xử lý. Mặc định 1.

        Returns:
            HTTP response chứa nội dung xuất file, kèm Content-Type và header do endpoint thiết lập.
        """
        response = HttpResponse(self.public_seo_service.sitemap(kind, page), content_type="application/xml")
        response["Cache-Control"] = "public, max-age=0, must-revalidate"
        return response
