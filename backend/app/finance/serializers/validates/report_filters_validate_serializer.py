"""Bộ lọc chung cho tổng hợp, biểu đồ và bản xuất."""

from typing import Any

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer
from app.finance.constants.report_scope import ReportScope
from app.finance.models.income import Income
from app.finance.utils.parse_uuid_list import parse_uuid_list


class ReportFiltersValidateSerializer(CoreValidateSerializer):
    """Giữ quy ước CSV của bộ lọc danh sách Income."""

    owner = serializers.CharField(required=False, allow_blank=True, default="")
    platform = serializers.CharField(required=False, allow_blank=True, default="")
    currency = serializers.CharField(required=False, allow_blank=True, default="")
    tax_status = serializers.CharField(required=False, allow_blank=True, default="")
    amount_status = serializers.CharField(required=False, allow_blank=True, default="")
    search = serializers.CharField(required=False, allow_blank=True, max_length=500, default="")
    needs_review = serializers.BooleanField(required=False, default=None, allow_null=True)
    has_invoice = serializers.BooleanField(required=False, default=None, allow_null=True)
    scope = serializers.ChoiceField(choices=list(ReportScope), required=False, allow_null=True, default=None)

    def get_fields(self) -> dict[str, Any]:
        """Field source trùng thuộc tính DRF Field nên khai trong bản đồ trường.

        Returns:
            Bản đồ các DRF Field, có bổ sung field source để tránh xung đột tên thuộc tính serializer.
        """
        fields = super().get_fields()
        fields["source"] = serializers.CharField(required=False, allow_blank=True, default="")
        return fields

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        """Không bỏ qua UUID/choice sai khi xuất hoặc tổng hợp.

        Args:
            attrs: Các giá trị trường đã qua bước kiểm tra riêng lẻ của serializer.

        Returns:
            Các trường đã kiểm tra ràng buộc liên trường và chuẩn hóa theo contract serializer.

        Raises:
            serializers.ValidationError: Giá trị trường không đáp ứng contract serializer.
        """
        for name in ("owner", "platform", "currency"):
            if attrs.get(name) and isinstance(attrs[name], str):
                parse_uuid_list(attrs[name])
        for name, choices in (
            ("tax_status", Income.TaxStatus.values),
            ("source", Income.Source.values),
            ("amount_status", Income.AmountStatus.values),
        ):
            if attrs.get(name) and any(item not in choices for item in attrs[name].split(",")):
                raise serializers.ValidationError({name: "Giá trị bộ lọc không hợp lệ."})
        return attrs
