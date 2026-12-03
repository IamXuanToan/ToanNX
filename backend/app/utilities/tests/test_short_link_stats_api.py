"""Kiểm tổng hợp link cá nhân: không giới hạn theo trang gần đây, không mở phạm vi ADMIN."""

from typing import Any

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.utilities.permissions.short_link_permission import ShortLinkPermission as P
from app.utilities.repositories.short_link_repository import ShortLinkRepository
from app.utilities.tests.factories.short_link_factory import ShortLinkFactory

pytestmark = pytest.mark.django_db
URL = "/api/v1/utilities/short-links/stats"


class TestShortLinkStatsApi(BaseApiTestCase):
    """Kiểm quyền đọc, thống kê cá nhân và ngân sách truy vấn độc lập số dòng."""

    def test_guest_and_missing_read_are_rejected(self, client: Any, user: Any, login: Any) -> None:
        """Endpoint có cùng quyền đọc tài nguyên, không lộ tổng số hay link cho khách."""
        self.assert_unauthorized(client.get(URL))
        self.assert_forbidden(login(user).get(URL), "PERMISSION_DENIED")

    @pytest.mark.parametrize("mode", ["member", "manage_all", "superuser"])
    def test_totals_cover_all_own_links_and_top_link_outside_recent_page(
        self, user: Any, login: Any, mode: str
    ) -> None:
        """Kể cả manage_all và owner query khác, thống kê Portal chỉ lấy link sống của mình."""
        grant(user, P.READ, *([P.MANAGE_ALL] if mode == "manage_all" else []))
        if mode == "superuser":
            user.is_superuser = True
            user.save(update_fields=["is_superuser"])
        top = ShortLinkFactory(owner=user, clicks_count=500)
        ShortLinkFactory.create_batch(6, owner=user, clicks_count=10)
        deleted = ShortLinkFactory(owner=user, clicks_count=10000)
        deleted.mark_deleted(actor=user)
        deleted.save()
        other = UserFactory()
        ShortLinkFactory(owner=other, clicks_count=99999)
        response = login(user).get(URL, {"owner": str(other.pk)})
        assert response["Cache-Control"] == "private, no-store"
        data = self.assert_success(response)
        assert data["total"] == 7
        assert data["total_clicks"] == 560
        assert len(data["top_links"]) == 5
        assert data["top_links"][0]["id"] == str(top.pk)
        assert all(item["owner"]["id"] == str(user.pk) for item in data["top_links"])

    def test_empty_totals_are_zero(self, user: Any, login: Any) -> None:
        """Người chưa tạo link nhận số 0 rõ ràng và danh sách top rỗng."""
        grant(user, P.READ)
        assert self.assert_success(login(user).get(URL)) == {"total": 0, "total_clicks": 0, "top_links": []}

    def test_repository_uses_two_queries_for_all_totals_and_bounded_top(self, user: Any) -> None:
        """Tổng hợp SQL không tải toàn bộ link hay tạo N+1 theo số dòng."""
        ShortLinkFactory.create_batch(12, owner=user, clicks_count=2)
        with CaptureQueriesContext(connection) as queries:
            stats = ShortLinkRepository().owner_statistics(user.pk)
        assert stats["total"] == 12
        assert stats["total_clicks"] == 24
        assert len(stats["top_links"]) == 5
        assert len(queries) == 2
