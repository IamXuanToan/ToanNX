"""Dữ liệu danh mục model giả, lưu local DB hoặc gắn vào transport mock trong test."""

from typing import Any

from app.system.constants.setting_key import SettingKey
from app.system.services.setting_service import SettingService


def model_catalog(*names: str, timeout: int | None = None) -> dict[str, Any]:
    """Dựng chuỗi model miễn phí giả mà không cần cấu hình ENV cũ.

    Args:
        names: Model chính rồi các model dự phòng theo thứ tự.
        timeout: Timeout riêng của danh mục; None để lấy cài đặt timeout mặc định.

    Returns:
        Cấu hình model chỉ chứa metadata giả dùng trong test.
    """
    config = {
        "primary_model": names[0] if names else "",
        "fallback_models": list(names[1:]),
        "free_only": True,
        "models": [
            {"id": name, "available": True, "supports_tools": True, "access_tier": "free"} for name in names
        ],
    }
    if timeout is not None:
        config["timeout_seconds"] = timeout
    return config


def configure_assistant_models(*names: str, timeout: int | None = None) -> None:
    """Lưu danh mục giả vào DB test thay cho các biến model ENV đã bỏ.

    Args:
        names: Model chính rồi các model dự phòng theo thứ tự.
        timeout: Timeout riêng cho danh mục test; None để dùng cài đặt timeout mặc định.
    """
    SettingService().set_setting_value(SettingKey.WORKSPACE_AI_MODELS, model_catalog(*names, timeout=timeout))
