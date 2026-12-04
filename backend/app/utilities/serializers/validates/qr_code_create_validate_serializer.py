"""Serializer kiểm dữ liệu POST /utilities/qr-codes."""

from typing import Any

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer
from app.utilities.models.qr_code import QrCode
from app.utilities.utils.qr_content import validate_qr_content


class QrCodeCreateValidateSerializer(CoreValidateSerializer):
    """Tên, loại, dữ liệu theo loại, kiểu dáng (tùy chọn)."""

    name = serializers.CharField(max_length=150, help_text="Tên mã QR.")
    qr_type = serializers.ChoiceField(choices=QrCode.Type.choices, help_text="BANK_TRANSFER, URL, TEXT.")
    content = serializers.JSONField(help_text="Dữ liệu theo loại (xem schema của từng loại).")
    design = serializers.JSONField(required=False, help_text="Kiểu dáng; trống = mặc định.")
    logo_id = serializers.UUIDField(required=False, allow_null=True, help_text="Id ảnh logo trong Thư viện.")

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        """Kiểm `content`/`design` theo loại.

        Args:
            attrs: Các giá trị trường đã qua bước kiểm tra riêng lẻ của serializer.

        Returns:
            Các trường đã kiểm tra ràng buộc liên trường và chuẩn hóa theo contract serializer.
        """
        attrs["content"], attrs["design"] = validate_qr_content(
            attrs["qr_type"], attrs["content"], attrs.get("design")
        )
        return attrs
