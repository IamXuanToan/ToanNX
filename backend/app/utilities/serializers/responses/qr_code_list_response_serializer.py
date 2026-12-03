"""Response một dòng của danh sách mã QR."""

from rest_framework import serializers

from app.system.serializers.responses.attachment_summary_response_serializer import (
    AttachmentSummaryResponseSerializer,
)
from app.utilities.models.qr_code import QrCode
from app.utilities.serializers.responses.qr_code_owner_response_serializer import (
    QrCodeOwnerResponseSerializer,
)


class QrCodeListResponseSerializer(serializers.ModelSerializer[QrCode]):
    """Ảnh nhỏ, tên, loại, owner, thời điểm."""

    image = AttachmentSummaryResponseSerializer(help_text="Ảnh PNG trong Thư viện.")
    owner = QrCodeOwnerResponseSerializer(help_text="Chủ sở hữu.")

    class Meta:
        """Khai báo model QrCode và các trường biểu diễn dữ liệu."""

        model = QrCode
        fields = ("id", "name", "qr_type", "image", "owner", "created_at", "updated_at")
        read_only_fields = fields
