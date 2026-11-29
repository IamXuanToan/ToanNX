"""Xuất báo cáo theo bộ lọc hiện tại, dữ liệu riêng tư trả trực tiếp dạng tệp."""

from typing import Any

from django.http import HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework.request import Request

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
        """Tối đa 10.000 dòng Excel/1.000 dòng Word và 10 MB."""
        content, mime, filename = self.report_export_service.export(self.get_actor(request), validated_data)
        response = HttpResponse(content, content_type=mime)
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        response["Cache-Control"] = "private, no-store"
        response["X-Content-Type-Options"] = "nosniff"
        return response
