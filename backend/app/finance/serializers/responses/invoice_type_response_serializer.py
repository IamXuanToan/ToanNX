"""Response loại hóa đơn."""

from rest_framework import serializers

from app.finance.models.invoice_type import InvoiceType


class InvoiceTypeResponseSerializer(serializers.ModelSerializer[InvoiceType]):
    """Thông tin loại hóa đơn dùng chung; owner_id ghi nhận người tạo ban đầu."""

    class Meta:
        """Contract danh mục loại hóa đơn chỉ đọc, gồm nguồn tạo cũ."""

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
