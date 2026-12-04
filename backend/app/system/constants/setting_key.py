"""Khóa cấu hình hệ thống (`system.Setting.key`) dùng trong code."""

from enum import StrEnum


class SettingKey(StrEnum):
    """Khóa cấu hình đã biết; khóa mới thêm vào đây thay vì viết chuỗi trực tiếp."""

    AUTH_GOOGLE_ENABLED = "auth_google_enabled"
    AUTH_GITHUB_ENABLED = "auth_github_enabled"
    WORKSPACE_ASSISTANT_CONFIG = "workspace_assistant_config"
    WORKSPACE_AI_TIMEOUT_SECONDS = "workspace_ai_timeout_seconds"
    WORKSPACE_AI_MODELS = "workspace_ai_models"
    SUPPORTED_LANGUAGES = "supported_languages"
    PUBLIC_FEEDBACK_CONFIG = "public_feedback_config"
    PUBLIC_FEEDBACK_AVATAR_URL = "public_feedback_avatar_url"
    PUBLIC_FEEDBACK_LAUNCHER_SIZE = "public_feedback_launcher_size"

    @classmethod
    def social_login(cls, provider: str) -> str:
        """Khóa bật/tắt đăng nhập mạng xã hội theo provider (`google`, `github`).

        Args:
            provider: Nhà cung cấp OAuth hoặc dịch vụ bên ngoài.

        Returns:
            Khóa cấu hình bật/tắt đăng nhập tương ứng nhà cung cấp OAuth.
        """
        return f"auth_{provider.lower()}_enabled"
