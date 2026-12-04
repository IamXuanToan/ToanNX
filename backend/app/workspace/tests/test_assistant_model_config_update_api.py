"""PATCH routing chỉ cho model hợp lệ từ catalog đã lưu."""

from typing import Any
from unittest.mock import patch

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.workspace.services.assistant_model_service import AssistantModelService
from app.workspace.services.xkiro_client import XkiroClient

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/assistant/models"


class TestAssistantModelUpdate(BaseApiTestCase):
    """Routing persisted, thứ tự không đổi và chống nâng gói khi free_only."""

    def test_routing_validation_and_access(self, client: Any, login: Any, user: Any, superuser: Any) -> None:
        payload = {"primary_model": "a", "fallback_models": ["b"], "free_only": True}
        self.assert_unauthorized(client.patch(URL, payload, format="json"))
        self.assert_forbidden(login(user).patch(URL, payload, format="json"), "PERMISSION_DENIED")
        with patch.object(
            XkiroClient,
            "fetch_models",
            return_value=[
                {
                    "id": name,
                    "access_tier": "free",
                    "access": {"available": True},
                    "capabilities": {"tools": True},
                }
                for name in ["a", "b"]
            ],
        ):
            AssistantModelService().sync(superuser)
        api = login(superuser)
        data = self.assert_success(api.patch(URL, payload, format="json"))
        assert data["fallback_models"] == ["b"]
        assert api.get(URL).json()["data"]["primary_model"] == "a"
        for invalid in [
            {},
            {**payload, "fallback_models": ["a"]},
            {**payload, "primary_model": "unknown"},
            {**payload, "models": []},
        ]:
            assert api.patch(URL, invalid, format="json").status_code == 400
