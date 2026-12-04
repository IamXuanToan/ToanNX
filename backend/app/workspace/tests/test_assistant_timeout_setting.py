"""Timeout AI lấy từ cài đặt nội bộ, giới hạn hợp lệ và không gọi mạng/DB."""

from unittest.mock import Mock

import pytest

from app.core.exceptions.validation_error import ValidationError
from app.system.constants.setting_key import SettingKey
from app.system.services.setting_service import SettingService
from app.workspace.services.xkiro_client import XkiroClient


def test_ai_uses_internal_timeout(settings):
    settings.XKIRO_API_BASE = "https://ai.example.test/v1"
    settings.XKIRO_API_KEY = "test-key"
    settings.XKIRO_MODEL = "test-model"
    settings.XKIRO_FALLBACK_MODELS = []
    settings.XKIRO_TIMEOUT_SECONDS = 10
    config, cache = Mock(), Mock()
    config.get_setting_value.return_value = 60
    cache.enabled = False
    client = XkiroClient(cache_service=cache, setting_service=config)
    client._post_once = Mock(return_value={"ok": True})
    assert client.chat_completion([{"role": "user", "content": "Chào"}])["ok"]
    assert client._post_once.call_args.kwargs["timeout"] == 60
    config.get_setting_value.assert_called_once_with(SettingKey.WORKSPACE_AI_TIMEOUT_SECONDS, default=10)


@pytest.mark.parametrize("value", [0, 61, True, "60", None])
def test_timeout_rejects_invalid_values(value):
    service = SettingService(repository=Mock())
    with pytest.raises(ValidationError):
        service._validate_setting(Mock(), SettingKey.WORKSPACE_AI_TIMEOUT_SECONDS, {"value": value})


def test_timeout_is_always_private():
    service = SettingService(repository=Mock())
    data = {"value": 60, "is_public": True}
    service._validate_setting(Mock(), SettingKey.WORKSPACE_AI_TIMEOUT_SECONDS, data)
    assert data["is_public"] is False
