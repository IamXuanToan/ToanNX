"""GET /finance/incomes/export: CSV giao dịch theo đúng bộ lọc của danh sách."""

from typing import Any

from django.http import HttpResponse
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework.request import Request

from app.core.constants.cache_control import PRIVATE_CACHE_CONTROL
from app.core.constants.defaults import CONTENT_TYPE_CSV, DEFAULT_HTTP_ENCODING
from app.core.filters.core_search_filter import SEARCH_MAX_LENGTH, CoreSearchFilter
from app.core.views.core_api_view import CoreApiView
from app.finance.constants.income_query_fields import INCOME_SEARCH_FIELDS
from app.finance.filters.income_filter import IncomeFilter
from app.finance.permissions.income_permission import IncomePermission
from app.finance.services.income_service import IncomeService
from app.system.decorators.require_permission import require_permission

_CSV_CONTENT_TYPE = f"{CONTENT_TYPE_CSV}; charset={DEFAULT_HTTP_ENCODING}"
_UTF8_BOM = "\ufeff"


class IncomeExportView(CoreApiView):
    """Ngoại lệ có chủ đích với envelope chuẩn: trả file CSV (BOM UTF-8 để Excel đọc đúng tiếng Việt)."""

    filterset_class = IncomeFilter
    search_fields = INCOME_SEARCH_FIELDS

    def __init__(self, **kwargs: Any) -> None:
        """Khai service thu nhập và bộ lọc DRF để lỗi bộ lọc được trả như endpoint danh sách.

        Args:
            **kwargs: Tùy chọn khởi tạo APIView của Django/DRF.
        """
        super().__init__(**kwargs)
        self.income_service = IncomeService()
        self.filter_backend = DjangoFilterBackend()
        self.search_backend = CoreSearchFilter()

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name=CoreSearchFilter.search_param,
                type={"type": "string", "maxLength": SEARCH_MAX_LENGTH},
                description="Từ khóa tìm kiếm giống danh sách thu nhập.",
            )
        ],
        responses={(200, CONTENT_TYPE_CSV): OpenApiResponse(OpenApiTypes.BINARY, description="CSV")},
    )
    @require_permission(IncomePermission.READ)
    def get(self, request: Request) -> HttpResponse:
        """Xuất thu-nhap.csv sau khi kiểm quyền và validate bộ lọc trong phạm vi owner.

        Args:
            request: Request chứa bộ lọc của danh sách thu nhập.

        Returns:
            Response CSV có BOM UTF-8 và header riêng tư, không cache.
        """
        queryset = self.filter_backend.filter_queryset(
            request, self.income_service.get_queryset_for(self.get_actor(request)), self
        )
        queryset = self.search_backend.filter_queryset(request, queryset, self)
        response = HttpResponse(
            _UTF8_BOM + self.income_service.export_csv(queryset.order_by("received_at")),
            content_type=_CSV_CONTENT_TYPE,
        )
        response["Content-Disposition"] = 'attachment; filename="thu-nhap.csv"'
        response["Cache-Control"] = PRIVATE_CACHE_CONTROL
        response["X-Content-Type-Options"] = "nosniff"
        return response
