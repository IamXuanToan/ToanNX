"""Xuất báo cáo theo bộ lọc hiện tại, dữ liệu riêng tư trả trực tiếp dạng tệp."""

from typing import Any

from django.http import HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework.request import Request

from app.core.constants.cache_control import PRIVATE_CACHE_CONTROL
from app.core.decorators.rate_limit import rate_limit
from app.core.decorators.validate_request import validate_request
from app.core.views.core_api_view import CoreApiView
from app.finance.constants.finance_rate_limit_key import FinanceRateLimitKey
from app.finance.permissions.income_permission import IncomePermission
from app.finance.permissions.report_permission import ReportPermission
from app.finance.serializers.validates.report_export_validate_serializer import ReportExportValidateSerializer
from app.finance.services.report_docx_service import MIME as DOCX_MIME
from app.finance.services.report_export_service import ReportExportService
from app.finance.services.report_xlsx_service import MIME as XLSX_MIME
from app.system.decorators.require_permission import require_permission


class ReportExportView(CoreApiView):
    """Yêu cầu cả quyền báo cáo và đọc giao dịch vì tệp chứa chi tiết."""

    def __init__(self, **kwargs: Any) -> None:
        """Khai báo service dựng báo cáo cho request xuất file.

        Args:
            **kwargs: Tùy chọn khởi tạo APIView của Django/DRF.
        """
        super().__init__(**kwargs)
        self.report_export_service = ReportExportService()

    @extend_schema(
        responses={
            (200, XLSX_MIME): OpenApiResponse(OpenApiTypes.BINARY, description="Excel"),
            (200, DOCX_MIME): OpenApiResponse(OpenApiTypes.BINARY, description="Word"),
        }
    )
    @require_permission(ReportPermission.READ, IncomePermission.READ, require_all=True)
    @rate_limit(FinanceRateLimitKey.REPORT_EXPORT)
    @validate_request(ReportExportValidateSerializer)
    def get(self, request: Request, validated_data: dict[str, Any]) -> HttpResponse:
        """Xuất báo cáo riêng tư, tối đa 10.000 dòng Excel/1.000 dòng Word và 10 MB.

        Args:
            request: Request đã qua xác thực và kiểm cả quyền báo cáo/đọc thu nhập.
            validated_data: Bộ lọc và định dạng đã qua ReportExportValidateSerializer.

        Returns:
            Response Excel hoặc Word, có filename tải xuống và chính sách private/no-store.
        """
        content, mime, filename = self.report_export_service.export(self.get_actor(request), validated_data)
        response = HttpResponse(content, content_type=mime)
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        response["Cache-Control"] = PRIVATE_CACHE_CONTROL
        response["X-Content-Type-Options"] = "nosniff"
        return response
