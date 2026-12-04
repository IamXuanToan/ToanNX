"""Tham số xuất tệp; tránh tên format dành riêng của DRF."""

from rest_framework import serializers

from app.finance.constants.report_scope import ReportScope
from app.finance.serializers.validates.report_summary_validate_serializer import (
    ReportSummaryValidateSerializer,
)


class ReportExportValidateSerializer(ReportSummaryValidateSerializer):
    """Mặc định xuất dữ liệu của chính người gọi."""

    export_format = serializers.ChoiceField(choices=("xlsx", "docx"))
    scope = serializers.ChoiceField(choices=list(ReportScope), default=ReportScope.PERSONAL)
