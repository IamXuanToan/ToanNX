"""Kiểm thử thông tin nhận diện Bot AI chỉ đọc: GET /api/v1/workspace/assistant/bot-profile."""

from typing import Any

import pytest

from app.core.tests.base.base_api_test_case import BaseApiTestCase
from app.system.tests.helpers.permission_helper import grant
from app.workspace.permissions.assistant_permission import AssistantPermission as P
from app.workspace.services.assistant_config_service import AssistantConfigService
from app.workspace.tests.helpers.assistant_models import configure_assistant_models

pytestmark = pytest.mark.django_db
URL = "/api/v1/workspace/assistant/bot-profile"


class TestAssistantBotProfileApi(BaseApiTestCase):
    """Kiểm thử chỉ trả Avatar/Tên/Model hiển thị cho nút tròn và không lộ Policy nội bộ."""

    def test_get_bot_profile_and_permissions(
        self, user: Any, superuser: Any, login: Any, client: Any, settings: Any
    ) -> None:
        configure_assistant_models("gemini-2.5-flash", "gpt-4o-mini")

        self.assert_unauthorized(client.get(URL))
        self.assert_forbidden(login(user).get(URL), "PERMISSION_DENIED")

        AssistantConfigService().update_config(
            superuser,
            {
                "assistant_name": "Trợ lý ToanNX",
                "launcher_size": "lg",
                "assistant_system_prompt": "Bí mật cấu hình nội bộ của Admin",
                "preferred_ai_model": "gemini-2.5-flash",
            },
        )
        grant(user, P.CHAT)
        data = self.assert_success(login(user).get(URL))
        assert data["name"] == "Trợ lý ToanNX"
        assert data["launcher_size"] == "lg"
        assert data["active_model"] == "gemini-2.5-flash"
        assert data["has_custom_policy"] is True
        assert data["chatbot_enabled"] is True
        assert "assistant_system_prompt" not in data
        assert "ai_daily_token_limit" not in data
        AssistantConfigService().update_config(superuser, {"chatbot_enabled": False})
        disabled = self.assert_success(login(user).get(URL))
        assert disabled["chatbot_enabled"] is False
        assert disabled["name"] == data["name"]
