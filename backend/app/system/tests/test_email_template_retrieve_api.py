"""Chi tiết mẫu email Portal phải giữ phạm vi cá nhân và ẩn nhóm vận hành Admin."""

from typing import Any

import pytest

from app.system.models.email_template import EmailTemplate
from app.system.permissions.email_template_permission import EmailTemplatePermission
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/system/email-templates"


@pytest.mark.parametrize("category", ["AUTH", "NOTIFICATION", "CUSTOM"])
def test_portal_detail_hides_operational_and_other_personal_templates(
    superuser: Any, user: Any, login: Any, category: str
) -> None:
    """Admin không mở được mẫu vận hành/người khác qua ID trong chế độ Portal.

    Args:
        superuser: Admin bỏ qua RBAC thông thường.
        user: Chủ sở hữu khác.
        login: Helper đăng nhập API thật.
        category: Nhóm email vận hành hoặc mẫu cá nhân người khác.
    """
    template = EmailTemplate.objects.create(
        code=f"hidden_{category.lower()}",
        name="Mẫu ngoài Portal",
        category=category,
        scope="PERSONAL" if category == "CUSTOM" else "SYSTEM",
        owner=user if category == "CUSTOM" else None,
        subject="Nội dung ngoài Portal",
    )
    api = login(superuser)
    assert api.get(f"{URL}/{template.pk}").status_code == 200
    assert api.get(f"{URL}/{template.pk}?portal_only=true").status_code == 404


def test_portal_list_and_detail_hide_own_operational_template(superuser: Any, login: Any) -> None:
    """Mẫu PERSONAL nhóm AUTH của chính Admin cũng không được hiển thị trong Portal.

    Args:
        superuser: Chủ sở hữu có toàn quyền.
        login: Helper đăng nhập API thật.
    """
    template = EmailTemplate.objects.create(
        code="own_operational",
        name="Mẫu vận hành cá nhân",
        category="AUTH",
        scope="PERSONAL",
        owner=superuser,
        subject="Xác thực",
    )
    api = login(superuser)
    listed = api.get(f"{URL}?portal_only=true").json()["data"]
    assert str(template.pk) not in {row["id"] for row in listed}
    assert api.get(f"{URL}/{template.pk}?portal_only=true").status_code == 404


@pytest.mark.parametrize("scope", ["PERSONAL", "SYSTEM"])
def test_portal_detail_keeps_permitted_templates(user: Any, login: Any, scope: str) -> None:
    """Giữ khả năng đọc mẫu CUSTOM cá nhân và mẫu SYSTEM ACTIVE dùng cho Portal.

    Args:
        user: Người dùng thường.
        login: Helper đăng nhập API thật.
        scope: Mẫu cá nhân hoặc mẫu dùng chung được phép.
    """
    grant(user, EmailTemplatePermission.READ)
    template = EmailTemplate.objects.create(
        code=f"allowed_{scope.lower()}",
        name="Mẫu Portal",
        category="CUSTOM",
        scope=scope,
        owner=user if scope == "PERSONAL" else None,
        status="ACTIVE",
        subject="Nội dung Portal",
    )
    assert login(user).get(f"{URL}/{template.pk}?portal_only=true").status_code == 200
