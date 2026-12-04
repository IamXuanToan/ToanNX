"""Metadata liên kết không ghi click và không làm lộ liên kết khóa."""

from datetime import timedelta
from typing import Any, cast
from unittest.mock import patch

import pytest
from django.utils import timezone

from app.utilities.models.short_link import ShortLink
from app.utilities.tests.factories.short_link_factory import ShortLinkFactory

pytestmark = pytest.mark.django_db


def test_metadata_does_not_record_clicks(client: Any) -> None:
    """Crawler SEO không tăng thống kê hay nhìn thấy URL đích."""
    link = cast(ShortLink, ShortLinkFactory(slug="CaseSensitive", name="Tên liên kết", description="Mô tả"))
    response = client.get(f"/api/v1/utilities/public/seo/short-links/{link.slug}")
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["title"] == link.name
    assert data["canonical_url"].endswith("/s/CaseSensitive")
    assert "destination_url" not in data
    link.refresh_from_db()
    assert link.clicks_count == 0


@pytest.mark.parametrize(
    "fields",
    [
        {"password_hash": "secret"},
        {"status": ShortLink.Status.INACTIVE},
        {"expires_at": timezone.now() - timedelta(days=1)},
    ],
)
def test_unindexable_link_is_hidden(client: Any, fields: dict[str, Any]) -> None:
    """Trang khóa, tắt và hết hạn không có metadata riêng."""
    link = cast(ShortLink, ShortLinkFactory(**fields))
    assert client.get(f"/api/v1/utilities/public/seo/short-links/{link.slug}").status_code == 404


def test_cached_metadata_has_no_db_queries_and_expires(
    client: Any, fake_redis: Any, django_assert_num_queries: Any
) -> None:
    """Metadata cache không đánh thức DB, nhưng không trả link quá hạn dù Redis còn khóa."""
    expiry = timezone.now() + timedelta(seconds=30)
    link = cast(ShortLink, ShortLinkFactory(expires_at=expiry))
    url = f"/api/v1/utilities/public/seo/short-links/{link.slug}"
    assert client.get(url).status_code == 200
    with django_assert_num_queries(0):
        assert client.get(url).status_code == 200
    with patch(
        "app.utilities.services.public_seo_service.timezone.now", return_value=expiry + timedelta(seconds=1)
    ):
        assert client.get(url).status_code == 404
