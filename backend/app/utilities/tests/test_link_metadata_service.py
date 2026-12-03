"""Kiểm dữ liệu metadata đã cache mà không gọi website hoặc AI thật."""

import json
from unittest.mock import Mock

import pytest

from app.utilities.services.link_metadata_service import LinkMetadataService


@pytest.mark.parametrize("price", [float("nan"), float("inf"), -2, True, {"value": 2}])
def test_old_cached_invalid_price_is_sanitized_without_fetch(price: object) -> None:
    """Bản vá cũng áp dụng metadata còn TTL, không chờ cache hết hạn sau bảy ngày."""
    cached = {"title": "Product", "price": price, "canonical_url": "https://example.com/product"}
    cache = Mock()
    cache.get_json.return_value = cached
    http = Mock()
    service = LinkMetadataService(http_client=http, cache_service=cache, xkiro_client=Mock())
    result = service.fetch_metadata("https://example.com/product", platforms=[])
    assert result["price"] is None
    assert cached["price"] is price
    http.fetch_html.assert_not_called()


@pytest.mark.parametrize(
    "content", [json.dumps({"title": ["invalid"], "description": True}), "[" * 2000 + "1" + "]" * 2000]
)
def test_malformed_ai_metadata_keeps_source_text(content: str) -> None:
    """Metadata AI sai kiểu hoặc quá sâu giữ manh mối nguồn, không lỗi hay hiện repr của object."""
    cache, http, ai = Mock(), Mock(), Mock()
    cache.get_json.return_value = None
    http.fetch_html.return_value = ("<title>Product</title>", "https://example.com/product")
    ai.is_configured.return_value = True
    ai.chat_completion.return_value = {"ok": True, "message": {"content": content}}
    result = LinkMetadataService(http_client=http, cache_service=cache, xkiro_client=ai).fetch_metadata(
        "https://example.com/product"
    )
    assert result["title"] == "Product"
    assert result["description"] == ""
