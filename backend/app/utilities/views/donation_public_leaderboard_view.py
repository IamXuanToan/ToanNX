"""API công khai lấy Bảng Vinh danh (Đồng, Bạc, Vàng) còn hiệu lực đếm ngược."""

import uuid
from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.request import Request

from app.core.constants.core_rate_limit_key import CoreRateLimitKey
from app.core.decorators.rate_limit import rate_limit
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.utilities.serializers.responses.donation_public_leaderboard_response_serializer import (
    DonationPublicLeaderboardResponseSerializer,
)
from app.utilities.services.donation_transaction_service import DonationTransactionService


class DonationPublicLeaderboardView(CoreApiView):
    """Bảng Vinh danh công khai trên trang Donate."""

    permission_classes: list[type[BasePermission]] = [AllowAny]

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service theo đúng quy chuẩn kiến trúc.

        Args:
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        super().__init__(**kwargs)
        self.donation_service = DonationTransactionService()

    @extend_schema(
        summary="Bảng vinh danh ủng hộ công khai",
        description="Lấy top người ủng hộ Bảng Đồng, Bạc, Vàng còn hạn đếm ngược.",
        responses=DonationPublicLeaderboardResponseSerializer(many=True),
    )
    @rate_limit(CoreRateLimitKey.PUBLIC_READ)
    def get(self, request: Request, page_id: uuid.UUID) -> CoreResponse:
        """Lấy danh sách người ủng hộ trên Bảng Vinh danh.

        Args:
            request: Request HTTP hiện tại, gồm người dùng, dữ liệu và metadata của yêu cầu.
            page_id: Khóa chính trang tùy chỉnh cần đọc dữ liệu.

        Returns:
            Phản hồi HTTP theo envelope của hệ thống, dữ liệu qua DonationPublicLeaderboardResponseSerializer.
        """
        leaderboard = self.donation_service.list_public_leaderboard(page_id)
        return CoreResponse(DonationPublicLeaderboardResponseSerializer(leaderboard, many=True).data)
