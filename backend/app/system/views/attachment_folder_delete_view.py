"""API xóa nhánh và tùy chọn xóa mềm file bên trong."""

from typing import Any
from uuid import UUID

from drf_spectacular.utils import extend_schema
from rest_framework.request import Request

from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.serializers.core_bulk_result_response_serializer import CoreBulkResultResponseSerializer
from app.core.views.core_api_view import CoreApiView
from app.system.decorators.require_permission import require_permission
from app.system.permissions.attachment_folder_permission import (
    AttachmentFolderPermission,
)
from app.system.serializers.validates.attachment_folder_delete_validate_serializer import (
    AttachmentFolderDeleteValidateSerializer,
)
from app.system.services.attachment_folder_service import AttachmentFolderService


class AttachmentFolderDeleteView(CoreApiView):
    """Service kiểm tra thêm quyền xóa file trước mọi thay đổi."""

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service xử lý xóa nhánh theo request.

        Args:
            **kwargs: Cấu hình khởi tạo APIView.
        """
        super().__init__(**kwargs)
        self.attachment_folder_service = AttachmentFolderService()

    @extend_schema(responses=CoreBulkResultResponseSerializer)
    @require_permission(AttachmentFolderPermission.FOLDER_DELETE)
    @validate_request(AttachmentFolderDeleteValidateSerializer)
    def post(self, request: Request, pk: UUID, validated_data: dict[str, Any]) -> CoreResponse:
        """Xóa mềm nhánh và áp dụng lựa chọn giữ hoặc xóa mềm tệp.

        Args:
            request: Request đã xác thực và có quyền xóa thư mục.
            pk: ID thư mục gốc trong phạm vi của actor.
            validated_data: Lựa chọn delete_files đã được kiểm tra.

        Returns:
            Envelope chứa số thư mục đã xóa mềm.

        Raises:
            AuthorizationError: Thiếu quyền xóa tệp khi chọn xóa cả tệp.
        """
        count = self.attachment_folder_service.delete_tree(self.get_actor(request), pk, **validated_data)
        return CoreResponse(CoreBulkResultResponseSerializer({"count": count}).data)
