"""GET catalog model yêu cầu quyền cấu hình, không tự gọi provider."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/assistant/models"


class TestAssistantModelList(BaseApiTestCase):
    """Catalog riêng tư chỉ dành tài khoản có quyền đọc cấu hình."""

    def test_access_and_empty_catalog(self, client: Any, login: Any, user: Any, superuser: Any) -> None:
        self.assert_unauthorized(client.get(URL))
        self.assert_forbidden(login(user).get(URL), "PERMISSION_DENIED")
        data = self.assert_success(login(superuser).get(URL))
        assert data["models"] == []
        assert data["free_only"] is True
        assert data["synced_at"] is None
