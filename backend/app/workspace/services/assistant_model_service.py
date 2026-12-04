"""Danh mục model và chuỗi dự phòng lưu DB, chỉ quản trị viên cấu hình."""

from typing import Any

from django.conf import settings
from django.utils import timezone

from app.core.exceptions.validation_error import ValidationError
from app.system.constants.setting_key import SettingKey
from app.system.services.setting_service import SettingService
from app.workspace.services.xkiro_client import XkiroClient


class AssistantModelService:
    """Đồng bộ metadata nhà cung cấp và xác thực model theo gói, quyền truy cập và tool."""

    def __init__(
        self, setting_service: SettingService | None = None, client: XkiroClient | None = None
    ) -> None:
        """Khai báo nơi lưu cấu hình và transport.

        Args:
            setting_service: Service cấu hình DB, None dùng service mặc định.
            client: Client danh mục AI, None tạo client cùng service cấu hình.
        """
        self.setting_service = setting_service or SettingService()
        self.client = client or XkiroClient(setting_service=self.setting_service)

    def get_config(self) -> dict[str, Any]:
        """Đọc danh mục đã lưu, không gọi nhà cung cấp khi mở màn hình.

        Returns:
            Danh mục, thời điểm sync và chuỗi model chính/dự phòng hiện tại.
        """
        stored = self.setting_service.get_setting_value(SettingKey.WORKSPACE_AI_MODELS, default={})
        raw = stored if isinstance(stored, dict) else {}
        return {
            "models": raw.get("models", []),
            "synced_at": raw.get("synced_at"),
            "primary_model": raw.get("primary_model", ""),
            "fallback_models": raw.get("fallback_models", []),
            "free_only": raw.get("free_only", True),
            "timeout_seconds": raw.get("timeout_seconds", settings.XKIRO_TIMEOUT_SECONDS),
        }

    def sync(self, actor: Any) -> dict[str, Any]:
        """Đồng bộ toàn bộ model, giữ lựa chọn cũ và thay catalog chỉ khi payload hợp lệ.

        Args:
            actor: Quản trị viên thực hiện đồng bộ.

        Returns:
            Cấu hình sau đồng bộ, bao gồm model hiện không truy cập được.

        Raises:
            ValidationError: Provider lỗi hoặc danh mục chứa ID không hợp lệ/trùng.
        """
        try:
            rows = self.client.fetch_models()
        except ValueError as exc:
            raise ValidationError(str(exc)) from exc
        models = []
        seen: set[str] = set()
        for row in rows:
            if not isinstance(row, dict) or not isinstance(row.get("id"), str):
                raise ValidationError("Metadata model không hợp lệ.")
            name = row["id"].strip()
            if not name or len(name) > 120 or name in seen:
                raise ValidationError("ID model không hợp lệ hoặc bị trùng.")
            seen.add(name)
            raw_access = row.get("access")
            raw_capabilities = row.get("capabilities")
            access = raw_access if isinstance(raw_access, dict) else {}
            capabilities = raw_capabilities if isinstance(raw_capabilities, dict) else {}
            models.append(
                {
                    "id": name,
                    "display_name": str(row.get("display_name") or name)[:200],
                    "access_tier": str(row.get("access_tier") or "unknown")[:30],
                    "available": access.get("available") is True,
                    "unavailable_reason": str(access.get("reason") or "")[:120],
                    "supports_tools": capabilities.get("tools") is True,
                    "context_length": row.get("context_length")
                    if isinstance(row.get("context_length"), int)
                    else None,
                }
            )
        config = self.get_config()
        config.update(models=models, synced_at=timezone.now().isoformat())
        return self._save(actor, config)

    def update(self, actor: Any, data: dict[str, Any]) -> dict[str, Any]:
        """Kiểm chuỗi model do Admin chọn, không tự chọn gói trả phí.

        Args:
            actor: Quản trị viên lưu cấu hình.
            data: Model chính, danh sách dự phòng theo thứ tự và cờ free_only đã validate kiểu.

        Returns:
            Cấu hình đã lưu khi tất cả lựa chọn hợp lệ.

        Raises:
            ValidationError: Model thiếu, trùng, không có quyền, không hỗ trợ tool hoặc sai gói.
        """
        config = self.get_config()
        chain = [data["primary_model"], *data["fallback_models"]]
        catalog = {item["id"]: item for item in config["models"]}
        if len(chain) != len(set(chain)):
            raise ValidationError(details={"fallback_models": ["Model chính và dự phòng không được trùng."]})
        for name in chain:
            item = catalog.get(name)
            if not item or not item["available"] or not item["supports_tools"]:
                raise ValidationError(
                    details={"primary_model": [f"Model {name} chưa khả dụng hoặc không hỗ trợ tool."]}
                )
            if data["free_only"] and item["access_tier"] != "free":
                raise ValidationError(
                    details={"free_only": ["Chỉ được chọn model free khi bật giới hạn miễn phí."]}
                )
        config.update(data)
        return self._save(actor, config)

    def _save(self, actor: Any, config: dict[str, Any]) -> dict[str, Any]:
        """Lưu cấu hình riêng tư qua service System và giữ audit actor.

        Args:
            actor: Người thực hiện thao tác cấu hình.
            config: Catalog và chuỗi model đã được kiểm tra.

        Returns:
            Chính cấu hình vừa được lưu.
        """
        self.setting_service.set_setting_value(
            SettingKey.WORKSPACE_AI_MODELS,
            config,
            actor=actor,
            is_public=False,
            category="workspace",
            description="Danh mục model AI và thứ tự dự phòng của chatbot.",
        )
        return config
