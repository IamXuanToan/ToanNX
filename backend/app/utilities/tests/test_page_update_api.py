"""Kiểm thử endpoint cập nhật trang: PATCH /api/v1/utilities/pages/{id}."""

from typing import Any, cast

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.models.user import User
from app.system.tests.factories.user_factory import UserFactory
from app.system.tests.helpers.permission_helper import grant
from app.utilities.models.page import Page
from app.utilities.permissions.page_permission import PagePermission as P
from app.utilities.tests.helpers.page_test_helper import (
    create_qr_image,
    get_seeded_path,
    make_doc,
    make_paragraph,
)

pytestmark = pytest.mark.django_db
BASE_URL = "/api/v1/utilities/pages"


class TestPageUpdateApi(BaseApiTestCase):
    """Kiểm thử chi tiết endpoint PATCH /api/v1/utilities/pages/{id}."""

    def test_update_content_version_conflict_409(self, user: Any, login: Any) -> None:
        """Cập nhật nội dung có kiểm tra optimistic locking qua content_version; lệch version bị 409."""
        grant(user, P.UPDATE)
        path = get_seeded_path("p")
        page = Page.objects.create(
            owner=user, path=path, title="Trang Version", slug="page-ver", content_version=1
        )
        api = login(user)

        # 1. Cập nhật đúng version=1 -> version tăng lên 2
        payload1 = {"content": make_doc(make_paragraph("Phiên bản 2")), "content_version": 1}
        res1 = api.patch(f"{BASE_URL}/{page.pk}", payload1, format="json")
        data1 = self.assert_success(res1, 200)
        assert data1["content_version"] == 2

        # 2. Gửi lại version cũ=1 -> bị 409 UTILITIES_PAGE_VERSION_CONFLICT
        res2 = api.patch(f"{BASE_URL}/{page.pk}", payload1, format="json")
        self.assert_error(res2, 409, "UTILITIES_PAGE_VERSION_CONFLICT")

    def test_update_content_validation_disallowed_nodes(self, user: Any, login: Any) -> None:
        """Validate cấm các node Tiptap không hợp lệ (script tag hoặc javascript: protocol link)."""
        grant(user, P.UPDATE)
        path = get_seeded_path("p")
        page = Page.objects.create(owner=user, path=path, title="Trang Bad Node", slug="bad-node")
        api = login(user)

        # 1. Node script không được hỗ trợ
        bad_node = make_doc({"type": "script", "content": []})
        res1 = api.patch(f"{BASE_URL}/{page.pk}", {"content": bad_node, "content_version": 1}, format="json")
        self.assert_error(res1, 400, "VALIDATION_ERROR")

        # 2. Link chứa javascript:alert
        js_link = make_doc(
            {
                "type": "paragraph",
                "content": [
                    {
                        "type": "text",
                        "text": "Link cấm",
                        "marks": [{"type": "link", "attrs": {"href": "javascript:alert(1)"}}],
                    }
                ],
            }
        )
        res2 = api.patch(f"{BASE_URL}/{page.pk}", {"content": js_link, "content_version": 1}, format="json")
        self.assert_error(res2, 400, "VALIDATION_ERROR")

    def test_update_content_image_unowned_attachment_rejected_400(self, user: Any, login: Any) -> None:
        """Chèn ảnh thuộc sở hữu người khác vào content bị 400 VALIDATION_ERROR."""
        grant(user, P.UPDATE)
        other_user = cast(User, UserFactory())
        foreign_attachment_id = create_qr_image(other_user)

        path = get_seeded_path("p")
        page = Page.objects.create(owner=user, path=path, title="Trang Ảnh", slug="page-img")
        api = login(user)

        foreign_image = make_doc(
            {"type": "image", "attrs": {"attachmentId": foreign_attachment_id, "alt": "x"}}
        )
        res = api.patch(
            f"{BASE_URL}/{page.pk}", {"content": foreign_image, "content_version": 1}, format="json"
        )
        self.assert_error(res, 400, "VALIDATION_ERROR")

    def test_update_owner_isolation_other_user_404(self, user: Any, login: Any) -> None:
        """Không thể sửa trang của người khác (404 NOT_FOUND bảo mật)."""
        grant(user, P.UPDATE)
        other_user = cast(User, UserFactory())
        path = get_seeded_path("p")
        other_page = Page.objects.create(owner=other_user, path=path, title="Gốc", slug="goc")

        api = login(user)
        res = api.patch(f"{BASE_URL}/{other_page.pk}", {"title": "Hack"}, format="json")
        self.assert_error(res, 404, "NOT_FOUND")

    def test_update_manage_all_can_update_other_user(self, user: Any, login: Any) -> None:
        """Có quyền MANAGE_ALL thì sửa được trang của người khác."""
        grant(user, P.UPDATE, P.MANAGE_ALL)
        other_user = cast(User, UserFactory())
        path = get_seeded_path("p")
        other_page = Page.objects.create(owner=other_user, path=path, title="Gốc", slug="goc")

        api = login(user)
        res = api.patch(f"{BASE_URL}/{other_page.pk}", {"title": "Admin Sửa"}, format="json")
        data = self.assert_success(res, 200)
        assert data["title"] == "Admin Sửa"

    def test_update_unauthenticated_rejected(self, client: Any) -> None:
        """Khách chưa đăng nhập bị 401."""
        res = client.patch(f"{BASE_URL}/00000000-0000-0000-0000-000000000000", {}, format="json")
        self.assert_unauthorized(res)

    def test_update_content_image_size_and_align_supported(self, user: Any, login: Any) -> None:
        """Cho phép lưu width và align (left/center/right/full) cho ảnh URL và Thư viện."""
        grant(user, P.UPDATE)
        attachment_id = create_qr_image(user)
        path = get_seeded_path("p")
        page = Page.objects.create(owner=user, path=path, title="Trang Ảnh Resize", slug="page-img-resize")
        api = login(user)

        content = make_doc(
            {
                "type": "image",
                "attrs": {
                    "src": "https://cdn.example.com/photo.jpg",
                    "alt": "Ảnh URL",
                    "width": "60%",
                    "align": "center",
                },
            },
            {
                "type": "image",
                "attrs": {
                    "attachmentId": attachment_id,
                    "alt": "Ảnh Thư viện",
                    "width": 320,
                    "align": "right",
                },
            },
        )
        res = api.patch(f"{BASE_URL}/{page.pk}", {"content": content, "content_version": 1}, format="json")
        data = self.assert_success(res, 200)
        nodes = data["content"]["content"]
        assert nodes[0]["attrs"]["width"] == "60%"
        assert nodes[0]["attrs"]["align"] == "center"
        assert nodes[1]["attrs"]["width"] == 320
        assert nodes[1]["attrs"]["align"] == "right"

        # Từ chối align lạ hoặc width chứa CSS độc hại
        bad_img = make_doc(
            {
                "type": "image",
                "attrs": {
                    "src": "https://cdn.example.com/photo.jpg",
                    "width": "50%; background:red",
                    "align": "diagonal",
                },
            }
        )
        res_bad = api.patch(
            f"{BASE_URL}/{page.pk}", {"content": bad_img, "content_version": 2}, format="json"
        )
        self.assert_error(res_bad, 400, "VALIDATION_ERROR")

    def test_update_forbidden_without_permission(self, user: Any, login: Any) -> None:
        """Đã đăng nhập nhưng thiếu quyền utilities.page.update bị 403."""
        path = get_seeded_path("p")
        page = Page.objects.create(owner=user, path=path, title="Trang", slug="p")
        api = login(user)
        res = api.patch(f"{BASE_URL}/{page.pk}", {"title": "Đổi"}, format="json")
        self.assert_forbidden(res)

    @pytest.mark.parametrize(
        "config",
        [
            {"items": [{"title": "Tên", "destinationUrl": "javascript:alert(1)"}]},
            {"items": [{"badge": {"text": "x" * 41}}]},
            {"items": [{"badge": {"text": "Hot", "effect": "animation: evil"}}]},
            {"items": [{"badge": {"text": "Hot", "effect": {"name": "wiggle"}}}]},
            {"items": [{"priceConfig": {"amount": -1}}]},
            {"platforms": [{"code": "store", "name": "Shop", "color": "red"}]},
            {"platforms": [{"code": "store", "iconUrl": "data:text/html,script"}]},
        ],
    )
    def test_product_config_rejects_invalid_data(self, user: Any, login: Any, config: dict[str, Any]) -> None:
        """JSON config cũng kiểm URL, giá, màu và giới hạn nhãn ở backend."""
        grant(user, P.UPDATE)
        page = Page.objects.create(owner=user, path=get_seeded_path("p"), title="Shop", slug="config-qa")
        response = login(user).patch(f"{BASE_URL}/{page.pk}", {"content_config": config}, format="json")
        self.assert_error(response, 400)
        page.refresh_from_db()
        assert page.content_config == {}

    @pytest.mark.parametrize("effect", ["none", "pulse", "wiggle", "color_cycle", "blink", "shine"])
    def test_update_product_badge_effect(self, user: Any, login: Any, effect: str) -> None:
        """Lưu và đọc lại hiệu ứng chung, hiệu ứng riêng cùng tùy chọn giá gốc."""
        grant(user, P.UPDATE)
        page = Page.objects.create(owner=user, path=get_seeded_path("p"), title="Shop", slug="badge-effect")
        response = login(user).patch(
            f"{BASE_URL}/{page.pk}",
            {
                "style_config": {
                    "badgeEffect": effect,
                    "platformBadgeEffect": effect,
                    "showOriginalPrice": effect == "none",
                },
                "content_config": {
                    "items": [{"title": "Màn hình", "badge": {"text": "Cao cấp", "effect": effect}}]
                },
            },
            format="json",
        )
        self.assert_success(response)
        page.refresh_from_db()
        assert page.style_config["badge_effect"] == effect
        assert page.style_config["platform_badge_effect"] == effect
        assert page.style_config["show_original_price"] is (effect == "none")
        assert page.content_config["items"][0]["badge"]["effect"] == effect
