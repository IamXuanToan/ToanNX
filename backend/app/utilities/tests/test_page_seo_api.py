"""Metadata chỉ chứa trang đã xuất bản, kể cả khi người gọi là chủ trang."""

from typing import Any

import pytest

from app.utilities.models.page import Page
from app.utilities.tests.helpers.page_test_helper import get_seeded_path

pytestmark = pytest.mark.django_db


def test_page_metadata_public_and_private_boundary(user: Any, client: Any, login: Any) -> None:
    """Metadata không đọc bản nháp và không tiết lộ content/owner/secret."""
    page = Page.objects.create(
        owner=user,
        path=get_seeded_path("p"),
        title="Tiêu đề",
        slug="ToanToChill",
        status=Page.Status.PUBLISHED,
        seo_title="SEO riêng",
        content_config={"secret": "hidden"},
    )
    url = f"/api/v1/utilities/public/seo/pages/p/{page.slug}"
    response = client.get(url)
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["title"] == "SEO riêng"
    assert data["canonical_url"].endswith("/p/ToanToChill")
    assert set(data) == {"title", "description", "canonical_url", "indexable"}
    page.status = Page.Status.DRAFT
    page.save(update_fields=["status"])
    assert login(user).get(url).status_code == 404
    assert client.get("/api/v1/utilities/public/seo/pages/p/missing").status_code == 404
