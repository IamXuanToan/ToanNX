"""Bảo đảm mọi metadata sự kiện registry có nhãn trên cả hai ngôn ngữ FE."""

import json
from pathlib import Path

import pytest

from app.core.registry.module_registry import module_registry


@pytest.mark.parametrize("locale", ["vi", "en"])
def test_notification_event_metadata_has_frontend_translation(locale: str) -> None:
    """Kiểm tên/mô tả của toàn registry runtime, không cần truy vấn DB.

    Args:
        locale: Ngôn ngữ UI được hỗ trợ cần có đủ metadata.
    """
    root = Path(__file__).resolve().parents[4]
    events = module_registry.notification_event_definitions()
    assert events
    messages: dict[str, dict] = {}
    for event in events:
        module, resource, action = event.code.split(".")
        if module not in messages:
            path = root / f"frontend/src/modules/{module}/messages/{locale}.json"
            messages[module] = json.loads(path.read_text(encoding="utf-8"))
        labels = messages[module]["notificationEvents"][resource][action]
        assert isinstance(labels["name"], str) and labels["name"].strip(), event.code
        assert isinstance(labels["description"], str) and labels["description"].strip(), event.code
