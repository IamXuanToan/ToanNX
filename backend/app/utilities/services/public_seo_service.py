"""Metadata công khai và sitemap phân trang, không ghi lượt truy cập."""

from math import ceil
from typing import Any
from urllib.parse import quote
from xml.etree.ElementTree import Element, SubElement, tostring

from django.utils import timezone

from app.core.cache.cache_service import CacheService
from app.core.constants.defaults import MAX_DEEP_PAGE_NUMBER, SUPPORTED_LOCALES
from app.core.exceptions.not_found_error import NotFoundError
from app.system.utils.frontend_url import get_frontend_origin
from app.utilities.constants.public_cache import (
    PUBLIC_CACHE_NAMESPACE,
    PUBLIC_CACHE_TTL_SECONDS,
    PUBLIC_MISSING_TTL_SECONDS,
)
from app.utilities.models.page import Page
from app.utilities.models.short_link import ShortLink
from app.utilities.repositories.page_repository import PageRepository
from app.utilities.repositories.short_link_repository import ShortLinkRepository

_PAGE_SIZE = 1000
_XML_NAMESPACE = "http://www.sitemaps.org/schemas/sitemap/0.9"


class PublicSeoService:
    """Chỉ đọc dữ liệu được phép công khai, cache theo namespace CRUD hiện có."""

    def __init__(self) -> None:
        """Khai báo repository và cache dùng chung."""
        self.page_repository = PageRepository()
        self.short_link_repository = ShortLinkRepository()
        self.cache_service = CacheService()

    def metadata(self, kind: str, slug: str, segment: str = "") -> dict[str, Any]:
        """Lấy metadata không tiết lộ trang nháp, khóa hoặc hết hạn.

        Args:
            kind: pages hoặc short-links.
            slug: Slug công khai của tài nguyên.
            segment: Đường dẫn giữa khi lấy metadata trang.

        Returns:
            Metadata chỉ có trường công khai và URL canonical tin cậy.

        Raises:
            NotFoundError: Tài nguyên không tồn tại hoặc không được phép công khai.
        """
        key = self._cache_key(f"seo:{kind}:{segment.lower()}:{slug.lower()}")
        cached = self.cache_service.get_json(key) if key else None
        if isinstance(cached, dict):
            if cached.get("missing"):
                raise NotFoundError()
            if not cached.get("expires_at") or float(cached["expires_at"]) > timezone.now().timestamp():
                return cached
        origin = get_frontend_origin(prefer_configured=True)
        data: dict[str, Any] | None = None
        ttl = PUBLIC_CACHE_TTL_SECONDS
        if kind == "pages":
            page = self.page_repository.find_by_url(segment, slug)
            if page is not None and page.status == Page.Status.PUBLISHED:
                data = {
                    "title": page.seo_title or page.title,
                    "description": page.seo_description or page.description,
                    "canonical_url": f"{origin}/{quote(page.path.segment)}/{quote(page.slug)}",
                    "indexable": True,
                }
        elif kind == "short-links":
            link = self.short_link_repository.find_by_slug(slug)
            if (
                link is not None
                and link.status == ShortLink.Status.ACTIVE
                and not link.password_hash
                and (link.expires_at is None or link.expires_at > timezone.now())
            ):
                data = {
                    "title": link.name,
                    "description": link.description,
                    "canonical_url": f"{origin}/s/{quote(link.slug)}",
                    "indexable": True,
                    "expires_at": link.expires_at.timestamp() if link.expires_at else None,
                }
                if link.expires_at:
                    ttl = min(ttl, max(1, int((link.expires_at - timezone.now()).total_seconds())))
        if data is None:
            if key:
                self.cache_service.set_json(key, {"missing": True}, PUBLIC_MISSING_TTL_SECONDS)
            raise NotFoundError()
        if key:
            self.cache_service.set_json(key, data, ttl)
        return data

    def sitemap(self, kind: str = "index", page: int = 1) -> str:
        """Tạo XML sitemap theo phần và loại phân trang quá sâu trước truy vấn.

        Args:
            kind: Loại index hoặc tập URL công khai cần xuất.
            page: Trang từ 1 đến MAX_DEEP_PAGE_NUMBER.

        Returns:
            XML tối đa 1000 URL, có cache theo thời hạn công khai.

        Raises:
            NotFoundError: Loại/trang không hợp lệ hoặc không có URL phù hợp.
        """
        if kind not in ("index", "static", "pages", "short-links") or not 1 <= page <= MAX_DEEP_PAGE_NUMBER:
            raise NotFoundError()
        key = self._cache_key(f"sitemap:{kind}:{page}")
        cached = self.cache_service.get_json(key) if key else None
        if (
            isinstance(cached, dict)
            and isinstance(cached.get("xml"), str)
            and (not cached.get("expires_at") or cached["expires_at"] > timezone.now().timestamp())
        ):
            return str(cached["xml"])
        origin = get_frontend_origin(prefer_configured=True)
        root = Element("sitemapindex" if kind == "index" else "urlset", xmlns=_XML_NAMESPACE)
        ttl = PUBLIC_CACHE_TTL_SECONDS
        if kind == "index":
            parts = [
                ("static", 1),
                ("pages", ceil(self.page_repository.sitemap_count() / _PAGE_SIZE)),
                ("short-links", ceil(self.short_link_repository.sitemap_count() / _PAGE_SIZE)),
            ]
            for name, count in parts:
                for number in range(1, count + 1):
                    SubElement(
                        SubElement(root, "sitemap"), "loc"
                    ).text = f"{origin}/sitemap-public/{name}/{number}.xml"
        elif kind == "static":
            if page != 1:
                raise NotFoundError()
            for locale in SUPPORTED_LOCALES:
                SubElement(SubElement(root, "url"), "loc").text = f"{origin}/{locale}"
        else:
            offset = (page - 1) * _PAGE_SIZE
            rows = (
                self.page_repository.sitemap_rows(offset, _PAGE_SIZE)
                if kind == "pages"
                else self.short_link_repository.sitemap_rows(offset, _PAGE_SIZE)
            )
            if not rows:
                raise NotFoundError()
            for row in rows:
                node = SubElement(root, "url")
                path = (
                    f"{quote(row['path__segment'])}/{quote(row['slug'])}"
                    if kind == "pages"
                    else f"s/{quote(row['slug'])}"
                )
                SubElement(node, "loc").text = f"{origin}/{path}"
                SubElement(node, "lastmod").text = row["updated_at"].isoformat()
                if row.get("expires_at"):
                    ttl = min(ttl, max(1, int((row["expires_at"] - timezone.now()).total_seconds())))
        xml = tostring(root, encoding="unicode", xml_declaration=True)
        if key:
            self.cache_service.set_json(
                key, {"xml": xml, "expires_at": timezone.now().timestamp() + ttl}, ttl
            )
        return xml

    def _cache_key(self, suffix: str) -> str | None:
        """Tạo khóa có version để tự mất hiệu lực sau khi nội dung công khai thay đổi.

        Args:
            suffix: Phần phân biệt loại dữ liệu, slug và trang.

        Returns:
            Khóa Redis hoặc None khi không lấy được version.
        """
        version = self.cache_service.namespace_version(PUBLIC_CACHE_NAMESPACE)
        return f"{PUBLIC_CACHE_NAMESPACE}:{version}:{suffix}" if version is not None else None
