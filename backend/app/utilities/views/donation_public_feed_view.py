"""API công khai lấy danh sách các lượt ủng hộ (Live Feed) cho trang Donate."""

import uuid
from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.request import Request

from app.core.constants.core_rate_limit_key import CoreRateLimitKey
from app.core.decorators.rate_limit import rate_limit
from app.core.decorators.validate_request import validate_request
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.utilities.serializers.responses.donation_public_feed_response_serializer import (
    DonationPublicFeedResponseSerializer,
)
from app.utilities.serializers.validates.donation_public_feed_query_validate_serializer import (
    DonationPublicFeedQueryValidateSerializer,
)
from app.utilities.services.donation_transaction_service import DonationTransactionService


class DonationPublicFeedView(CoreApiView):
    """Feed ủng hộ công khai trên trang Donate."""

    permission_classes: list[type[BasePermission]] = [AllowAny]

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service đọc feed công khai.

        Args:
            **kwargs: Tham số khởi tạo của DRF view.
        """
        super().__init__(**kwargs)
        self.donation_service = DonationTransactionService()

    @extend_schema(
        summary="Danh sách lượt ủng hộ công khai",
        description="Lấy danh sách lượt quyên góp gần nhất đã kiểm duyệt, hỗ trợ phân trang cuộn tiếp.",
        parameters=[DonationPublicFeedQueryValidateSerializer],
        responses=DonationPublicFeedResponseSerializer(many=True),
    )
    @rate_limit(CoreRateLimitKey.PUBLIC_READ)
    @validate_request(DonationPublicFeedQueryValidateSerializer)
    def get(self, request: Request, page_id: uuid.UUID, validated_data: dict[str, Any]) -> CoreResponse:
        """Lấy feed đã kiểm duyệt với phân trang được giới hạn trước truy vấn.

        Args:
            request: Request có query limit và page tùy chọn.
            page_id: ID trang Donate cần lấy feed.
            validated_data: Query đã kiểm bằng serializer, gồm page và limit.

        Returns:
            Danh sách lượt ủng hộ được phép công khai.

        Raises:
            ValidationError: Query không phải số nguyên hoặc trang vượt giới hạn.
        """
        limit = min(max(1, validated_data["limit"]), 100)
        page = max(1, validated_data["page"])
        feed = self.donation_service.list_public_feed(page_id, limit=limit, page=page)
        return CoreResponse(DonationPublicFeedResponseSerializer(feed, many=True).data)
