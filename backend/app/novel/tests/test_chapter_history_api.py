"""Kiểm tab lịch sử chương qua endpoint GET /novel/chapters/{id}/history."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.novel.permissions.chapter_permission import ChapterPermission as P
from app.novel.tests.factories.novel_factory import NovelFactory
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/novel/chapters"


class TestChapterHistoryApi(BaseApiTestCase):
    """Lịch sử dùng quyền đọc của bản ghi, không mở quyền cập nhật."""

    def test_history_contains_real_create_and_update(self, user: Any, login: Any) -> None:
        """Tạo/sửa qua API sinh mốc và GET history trả đúng field trước/sau."""
        grant(user, P.CREATE, P.UPDATE, P.READ)
        api = login(user)
        novel: Any = NovelFactory(owner=user)
        item = self.assert_success(
            api.post(
                URL,
                {
                    "novel_id": str(novel.pk),
                    "chapter_number": 1,
                    "title": "UI history trước",
                    "content": "Nội dung QA",
                },
                format="json",
            ),
            201,
        )
        self.assert_success(api.patch(f"{URL}/{item['id']}", {"title": "UI history sau"}, format="json"))
        history = self.assert_success(api.get(f"{URL}/{item['id']}/history"))
        assert [entry["action"] for entry in history] == ["UPDATE", "CREATE"]
        assert history[0]["changes"]["title"] == ["UI history trước", "UI history sau"]

    def test_history_denies_missing_read_permission(self, user: Any, login: Any) -> None:
        """Đăng nhập không có quyền đọc bị từ chối trước khi truy bản ghi."""
        self.assert_forbidden(login(user).get(f"{URL}/00000000-0000-0000-0000-000000000000/history"))

    def test_history_denies_anonymous(self, client: Any) -> None:
        """Khách không được đọc lịch sử của tài nguyên quản trị."""
        self.assert_unauthorized(client.get(f"{URL}/00000000-0000-0000-0000-000000000000/history"))
