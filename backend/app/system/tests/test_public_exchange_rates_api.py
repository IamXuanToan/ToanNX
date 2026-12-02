"""Test API GET /api/v1/system/exchange-rates/public."""

from unittest.mock import MagicMock, patch

import pytest
import requests

pytestmark = pytest.mark.django_db


def test_public_exchange_rates_returns_data_from_client(client):
    """Endpoint công khai trả về bảng tỷ giá Vietcombank và không chạm DB."""
    sample_items = [
        {
            "code": "USD",
            "name": "US DOLLAR",
            "cash": "25830.00",
            "transfer": "25860.00",
            "sell": "26240.00",
        }
    ]
    with (
        patch("app.system.services.public_exchange_rate_service.CacheService") as mock_cache_cls,
        patch("app.system.services.public_exchange_rate_service.VietcombankRateClient") as mock_vcb_cls,
    ):
        mock_cache = MagicMock()
        mock_cache.get_json.return_value = None
        mock_cache_cls.return_value = mock_cache

        mock_vcb = MagicMock()
        mock_vcb.fetch_all_rates.return_value = ("2026-12-02 09:00:00", sample_items)
        mock_vcb_cls.return_value = mock_vcb

        response = client.get("/api/v1/system/exchange-rates/public")

    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["provider"] == "Vietcombank"
    assert body["data"]["stale"] is False
    assert body["data"]["items"][0]["code"] == "USD"
    mock_cache.set_json.assert_called_once()


def test_public_exchange_rates_fallback_when_vcb_fails(client):
    """Khi Vietcombank lỗi kết nối, trả stale=True và items rỗng, không 500."""
    with (
        patch("app.system.services.public_exchange_rate_service.CacheService") as mock_cache_cls,
        patch("app.system.services.public_exchange_rate_service.VietcombankRateClient") as mock_vcb_cls,
    ):
        mock_cache = MagicMock()
        mock_cache.get_json.return_value = None
        mock_cache_cls.return_value = mock_cache

        mock_vcb = MagicMock()
        mock_vcb.fetch_all_rates.side_effect = requests.RequestException("timeout")
        mock_vcb_cls.return_value = mock_vcb

        response = client.get("/api/v1/system/exchange-rates/public")

    assert response.status_code == 200
    body = response.json()
    assert body["data"]["stale"] is True
    assert body["data"]["items"] == []
