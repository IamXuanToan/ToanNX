"""Sitemap index trỏ đến các phần có giới hạn và cache công khai."""

from typing import Any

import pytest
from defusedxml.ElementTree import fromstring

from app.utilities.tests.factories.short_link_factory import ShortLinkFactory

pytestmark = pytest.mark.django_db


def test_sitemap_index(client: Any) -> None:
    """Crawler lần theo index đến từng phần XML."""
    ShortLinkFactory()
    response = client.get("/api/v1/utilities/public/sitemap.xml")
    assert response.status_code == 200
    assert response["Content-Type"].startswith("application/xml")
    xml = fromstring(response.content)
    assert xml.tag.endswith("sitemapindex")
    assert b"/sitemap-public/short-links/1.xml" in response.content
    assert b"/sitemap-public/static/1.xml" in response.content
