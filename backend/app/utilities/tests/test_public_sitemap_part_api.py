"""Phần sitemap lọc URL riêng tư và giữ nguyên case."""

from datetime import timedelta
from typing import Any

import pytest
from defusedxml.ElementTree import fromstring
from django.utils import timezone

from app.utilities.models.page import Page
from app.utilities.tests.factories.short_link_factory import ShortLinkFactory
from app.utilities.tests.helpers.page_test_helper import get_seeded_path

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("kind", ["pages", "short-links"])
def test_sitemap_rejects_oversized_page(client: Any, kind: str) -> None:
    """Đường dẫn công khai không được tạo OFFSET vượt bigint của PostgreSQL."""
    response = client.get(f"/api/v1/utilities/public/sitemap/{kind}/{2**63}.xml")
    assert response.status_code == 404


def test_sitemap_only_public_urls(user: Any, client: Any) -> None:
    """Không có trang nháp, khóa, xóa mềm hoặc hết hạn trong XML."""
    Page.objects.create(
        owner=user, path=get_seeded_path("p"), title="Công khai", slug="MyPage", status=Page.Status.PUBLISHED
    )
    Page.objects.create(owner=user, path=get_seeded_path("p"), title="Nháp", slug="Private")
    ShortLinkFactory(slug="MyLink")
    ShortLinkFactory(slug="Locked", password_hash="secret")
    ShortLinkFactory(slug="Expired", expires_at=timezone.now() - timedelta(days=1))
    for kind, expected in [("pages", "/p/MyPage"), ("short-links", "/s/MyLink")]:
        response = client.get(f"/api/v1/utilities/public/sitemap/{kind}/1.xml")
        assert response.status_code == 200
        urls = [str(node.text) for node in fromstring(response.content).iter() if node.tag.endswith("loc")]
        assert any(url.endswith(expected) for url in urls)
        assert all(not any(word in url for word in ["Private", "Locked", "Expired"]) for url in urls)
    assert client.get("/api/v1/utilities/public/sitemap/pages/0.xml").status_code == 404
