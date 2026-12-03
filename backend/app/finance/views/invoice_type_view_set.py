"""CRUD loại hóa đơn dùng chung base."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request

from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.serializers.core_bulk_result_response_serializer import CoreBulkResultResponseSerializer
from app.core.serializers.core_replace_validate_serializer import CoreReplaceValidateSerializer
from app.core.views.core_model_view_set import CoreModelViewSet
from app.finance.filters.invoice_type_filter import InvoiceTypeFilter
from app.finance.models.invoice_type import InvoiceType
from app.finance.permissions.invoice_type_permission import InvoiceTypePermission as P
from app.finance.serializers.responses.invoice_type_response_serializer import InvoiceTypeResponseSerializer
from app.finance.serializers.validates.invoice_type_bulk_update_validate_serializer import (
    InvoiceTypeBulkUpdateValidateSerializer,
)
from app.finance.serializers.validates.invoice_type_create_validate_serializer import (
    InvoiceTypeCreateValidateSerializer,
)
from app.finance.serializers.validates.invoice_type_update_validate_serializer import (
    InvoiceTypeUpdateValidateSerializer,
)
from app.finance.services.invoice_type_replacement_service import InvoiceTypeReplacementService
from app.finance.services.invoice_type_service import InvoiceTypeService
from app.system.types.permission_rule import permission_rule


class InvoiceTypeViewSet(CoreModelViewSet[InvoiceType]):
    """CRUD có owner isolation, history và thao tác hàng loạt."""

    service_class = InvoiceTypeService
    filterset_class = InvoiceTypeFilter
    search_fields = ("name",)
    ordering_fields = ("name", "sort_order", "is_active", "created_at")
    ordering = ("sort_order", "name", "pk")
    list_serializer_class = InvoiceTypeResponseSerializer
    detail_serializer_class = InvoiceTypeResponseSerializer
    create_serializer_class = InvoiceTypeCreateValidateSerializer
    update_serializer_class = InvoiceTypeUpdateValidateSerializer
    bulk_update_serializer_class = InvoiceTypeBulkUpdateValidateSerializer
    bulk_delete_enabled = True
    history_enabled = True
    action_permissions = {
        "replace": permission_rule(P.DELETE, P.UPDATE, require_all=True),
        "list": permission_rule(P.READ),
        "retrieve": permission_rule(P.READ),
        "create": permission_rule(P.CREATE),
        "partial_update": permission_rule(P.UPDATE),
        "destroy": permission_rule(P.DELETE),
        "history": permission_rule(P.READ),
        "bulk_delete": permission_rule(P.DELETE),
        "bulk_update": permission_rule(P.UPDATE),
    }

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service thay thế độc lập với service CRUD.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.replacement_service = InvoiceTypeReplacementService()

    @extend_schema(responses=CoreBulkResultResponseSerializer)
    @action(detail=True, methods=["post"])
    @validate_request(CoreReplaceValidateSerializer)
    def replace(self, request: Request, validated_data: dict[str, Any], pk: Any = None) -> CoreResponse:
        """Thay thế tham chiếu qua service tài nguyên rồi xóa danh mục, rollback khi lỗi.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            validated_data: Dữ liệu đã qua serializer kiểm tra và chuẩn hóa.
            pk: Khóa chính bản ghi cần xử lý. Mặc định None.

        Returns:
            Phản hồi HTTP chứa kết quả thay thế các tham chiếu sang danh mục mới.
        """
        count = self.replacement_service.replace(
            self.get_actor(request), pk, validated_data["replacement_id"]
        )
        return CoreResponse(CoreBulkResultResponseSerializer({"count": count}).data)
