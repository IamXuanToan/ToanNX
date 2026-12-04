"""Endpoint HTTP GET /system/exchange-rates/public."""

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.request import Request

from app.core.constants.core_rate_limit_key import CoreRateLimitKey
from app.core.decorators.rate_limit import rate_limit
from app.core.responses.core_response import CoreResponse
from app.core.views.core_api_view import CoreApiView
from app.system.serializers.responses.public_exchange_rate_response_serializer import (
    PublicExchangeRateResponseSerializer,
)
from app.system.services.public_exchange_rate_service import PublicExchangeRateService


class PublicExchangeRateView(CoreApiView):
    """Cung cấp bảng tỷ giá Vietcombank công khai (cache Redis, không chạm DB)."""

    authentication_classes: list[Any] = []
    permission_classes: list[type[BasePermission]] = [AllowAny]

    def __init__(self, **kwargs: Any) -> None:
        """Khởi tạo service.

        Args:
            **kwargs: Tham số của DRF.
        """
        super().__init__(**kwargs)
        self.public_exchange_rate_service = PublicExchangeRateService()

    @extend_schema(responses=PublicExchangeRateResponseSerializer)
    @rate_limit(CoreRateLimitKey.PUBLIC_READ)
    def get(self, request: Request) -> CoreResponse:
        """Trả về bảng tỷ giá Vietcombank công khai đã được cache Redis.

        Args:
            request: Request HTTP.

        Returns:
            Bảng tỷ giá công khai.
        """
        payload = self.public_exchange_rate_service.get_public_rates()
        return CoreResponse(payload)
