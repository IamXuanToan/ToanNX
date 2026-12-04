"""Service lấy bảng tỷ giá công khai Vietcombank có cache Redis, không chạm DB."""

import logging
from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

import requests

from app.core.cache.cache_service import CacheService
from app.system.services.vietcombank_rate_client import VietcombankRateClient

logger = logging.getLogger(__name__)

_VN_TZ = ZoneInfo("Asia/Ho_Chi_Minh")
_CACHE_TTL_SECONDS = 1800
_CACHE_KEY_PREFIX = "system:exchange_rates:vcb"
_LOOKBACK_DAYS = 3


class PublicExchangeRateService:
    """Cung cấp bảng tỷ giá Vietcombank cho trang công khai qua Redis cache (`0` query DB)."""

    def __init__(
        self,
        cache_service: CacheService | None = None,
        rate_client: VietcombankRateClient | None = None,
    ) -> None:
        """Khởi tạo service với Redis cache và Vietcombank client.

        Args:
            cache_service: Dịch vụ cache Redis dùng chung.
            rate_client: Client gọi API Vietcombank.
        """
        self.cache_service = cache_service or CacheService()
        self.rate_client = rate_client or VietcombankRateClient()

    def get_public_rates(self) -> dict[str, Any]:
        """Lấy bảng tỷ giá Vietcombank hôm nay (lùi tối đa 3 ngày nếu ngày nghỉ).

        Returns:
            Dictionary gồm `date`, `updated_at`, `source`, `stale`, `items`.
        """
        today = datetime.now(_VN_TZ).date()
        cache_key = f"{_CACHE_KEY_PREFIX}:{today.isoformat()}"
        cached = self.cache_service.get_json(cache_key)
        if isinstance(cached, dict) and isinstance(cached.get("items"), list) and cached["items"]:
            return cached

        for offset in range(_LOOKBACK_DAYS + 1):
            target_day = today - timedelta(days=offset)
            try:
                updated_at, items = self.rate_client.fetch_all_rates(target_day)
            except (requests.RequestException, ValueError) as exc:
                logger.warning("Không tải được tỷ giá Vietcombank ngày %s: %s", target_day, exc)
                break
            if items:
                payload: dict[str, Any] = {
                    "date": target_day.isoformat(),
                    "updated_at": updated_at,
                    "provider": "Vietcombank",
                    "stale": False,
                    "items": items,
                }
                self.cache_service.set_json(cache_key, payload, _CACHE_TTL_SECONDS)
                return payload

        return {
            "date": today.isoformat(),
            "updated_at": None,
            "provider": "Vietcombank",
            "stale": True,
            "items": [],
        }
