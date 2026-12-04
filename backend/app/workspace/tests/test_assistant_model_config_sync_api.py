"""POST catalog đồng bộ metadata từ provider, không nhận chuỗi model từ request."""

from typing import Any
from unittest.mock import patch

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.workspace.services.xkiro_client import XkiroClient

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/assistant/models"


class TestAssistantModelSync(BaseApiTestCase):
    """Đồng bộ có kiểm quyền và không phá catalog cũ nếu provider lỗi."""

    def test_sync_and_permissions(self, client: Any, login: Any, user: Any, superuser: Any) -> None:
        self.assert_unauthorized(client.post(URL, {}, format="json"))
        self.assert_forbidden(login(user).post(URL, {}, format="json"), "PERMISSION_DENIED")
        with patch.object(
            XkiroClient,
            "fetch_models",
            return_value=[
                {
                    "id": "free",
                    "access_tier": "free",
                    "access": {"available": True},
                    "capabilities": {"tools": True},
                }
            ],
        ):
            data = self.assert_success(login(superuser).post(URL, {}, format="json"))
        assert data["models"][0]["id"] == "free"
        assert data["models"][0]["available"] is True
        with patch.object(XkiroClient, "fetch_models", side_effect=ValueError("Provider lỗi")):
            assert login(superuser).post(URL, {}, format="json").status_code == 400
        assert login(superuser).get(URL).json()["data"]["models"][0]["id"] == "free"
