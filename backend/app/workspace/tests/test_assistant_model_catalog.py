"""Danh mục provider: free/paid, quyền truy cập/tool và routing không tự nâng gói."""

from unittest.mock import Mock

import pytest

from app.core.exceptions.validation_error import ValidationError
from app.workspace.services.assistant_model_service import AssistantModelService
from app.workspace.services.xkiro_client import XkiroClient


def test_sync_keeps_all_tiers_and_normalizes_access() -> None:
    config = Mock()
    config.get_setting_value.return_value = {}
    client = Mock()
    client.fetch_models.return_value = [
        {
            "id": "free-model",
            "access_tier": "free",
            "access": {"available": True},
            "capabilities": {"tools": True},
        },
        {
            "id": "paid-model",
            "access_tier": "paid",
            "access": {"available": False, "reason": "payment_required"},
            "capabilities": {"tools": True},
        },
    ]
    result = AssistantModelService(setting_service=config, client=client).sync(Mock())
    assert len(result["models"]) == 2
    assert result["models"][1]["unavailable_reason"] == "payment_required"
    assert result["free_only"] is True
    assert config.set_setting_value.call_args.kwargs["is_public"] is False


@pytest.mark.parametrize("selected", ["paid", "no-tools", "unavailable", "missing"])
def test_rejects_ineligible_routing(selected: str) -> None:
    config = Mock()
    config.get_setting_value.return_value = {
        "models": [
            {"id": "paid", "available": True, "supports_tools": True, "access_tier": "paid"},
            {"id": "no-tools", "available": True, "supports_tools": False, "access_tier": "free"},
            {"id": "unavailable", "available": False, "supports_tools": True, "access_tier": "free"},
        ]
    }
    with pytest.raises(ValidationError):
        AssistantModelService(setting_service=config).update(
            Mock(), {"primary_model": selected, "fallback_models": [], "free_only": True}
        )
    config.set_setting_value.assert_not_called()


def test_runtime_uses_only_selected_chain(settings) -> None:
    settings.XKIRO_MODEL = "env-model"
    settings.XKIRO_FALLBACK_MODELS = ["paid-env"]
    config = Mock()
    config.get_setting_value.return_value = {
        "primary_model": "main",
        "fallback_models": ["backup"],
        "free_only": True,
        "models": [
            {"id": name, "available": True, "supports_tools": True, "access_tier": "free"}
            for name in ["main", "backup"]
        ],
    }
    cache = Mock()
    cache.enabled = False
    assert XkiroClient(setting_service=config, cache_service=cache).candidate_models("old-preference") == [
        "main",
        "backup",
    ]


@pytest.mark.parametrize("stored", [{}, {"models": []}, {"primary_model": "removed", "models": []}])
def test_missing_catalog_never_uses_legacy_env_or_caller_model(settings, stored) -> None:
    """Chưa chọn model hoặc model bị gỡ không được tự chạy tên từ ENV/caller cũ."""
    settings.XKIRO_API_BASE = "https://ai.example.test/v1"
    settings.XKIRO_API_KEY = "test-key"
    settings.XKIRO_MODEL = "old-env-model"
    settings.XKIRO_FALLBACK_MODELS = ["old-paid-model"]
    config = Mock()
    config.get_setting_value.return_value = stored
    client = XkiroClient(setting_service=config, cache_service=Mock(enabled=False), session=Mock())
    assert client.candidate_models("caller-model") == []
    assert client.chat_completion([])["error_type"] == "no_models"
    client.session.post.assert_not_called()


def test_runtime_skips_models_that_became_paid_unavailable_or_toolless() -> None:
    """Thay đổi catalog sau đồng bộ phải được áp dụng ngay lúc gọi, giữ đúng thứ tự dự phòng."""
    from app.workspace.tests.helpers.assistant_models import model_catalog

    catalog = model_catalog("main", "paid", "offline", "text-only", "backup")
    catalog["models"][0]["available"] = False
    catalog["models"][1]["access_tier"] = "paid"
    catalog["models"][2]["available"] = False
    catalog["models"][3]["supports_tools"] = False
    config = Mock()
    config.get_setting_value.return_value = catalog
    client = XkiroClient(setting_service=config, cache_service=Mock(enabled=False))
    assert client.candidate_models() == ["backup"]
