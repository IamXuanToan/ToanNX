"""Response loại hóa đơn."""

from rest_framework import serializers

from app.finance.models.invoice_type import InvoiceType


class InvoiceTypeResponseSerializer(serializers.ModelSerializer[InvoiceType]):
    """Thông tin danh mục cá nhân, không chứa dữ liệu nhạy cảm."""

    class Meta:
        model = InvoiceType
        fields = (
            "id",
            "owner_id",
            "name",
            "is_active",
            "sort_order",
            "semantic_code",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
