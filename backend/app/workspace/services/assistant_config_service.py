"""Nghiệp vụ cấu hình Chatbot AI toàn hệ thống (chỉ Admin chỉnh sửa, lưu trong `system.Setting`)."""

from datetime import time
from typing import Any

from app.core.exceptions.validation_error import ValidationError
from app.system.constants.setting_key import SettingKey
from app.system.services.attachment_service import AttachmentService
from app.system.services.setting_service import SettingService
from app.system.services.telegram_bot_service import TelegramBotService
from app.workspace.constants.assistant_launcher_size import AssistantLauncherSize
from app.workspace.constants.group_tool_policy import GroupToolPolicy
from app.workspace.constants.workspace_defaults import (
    ALLOWED_DIGEST_SECTIONS,
    ASSISTANT_COMMANDS,
    DEFAULT_ASSISTANT_SYSTEM_PROMPT,
    DEFAULT_DIGEST_SECTIONS,
    DEFAULT_DIGEST_TIME_SLOTS,
    DEFAULT_REMINDER_DAYS_BEFORE,
    DEFAULT_WARRANTY_ALERT_DAYS,
)

VALID_GROUP_POLICIES = frozenset(item.value for item in GroupToolPolicy)
VALID_LAUNCHER_SIZES = frozenset(item.value for item in AssistantLauncherSize)


class AssistantConfigService:
    """Quản lý Avatar, Tên, Policy, Model ưu tiên, giới hạn token và chính sách Bot Telegram AI."""

    def __init__(
        self,
        setting_service: SettingService | None = None,
        attachment_service: AttachmentService | None = None,
        telegram_bot_service: TelegramBotService | None = None,
    ) -> None:
        """Khởi tạo phụ thuộc `system.SettingService`, `AttachmentService` và `TelegramBotService`.

        Args:
            setting_service: Service `SettingService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `SettingService` mặc định.
            attachment_service: Service `AttachmentService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `AttachmentService` mặc định.
            telegram_bot_service: Service `TelegramBotService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `TelegramBotService` mặc định.
        """
        self.setting_service = setting_service or SettingService()
        self.attachment_service = attachment_service or AttachmentService()
        self.telegram_bot_service = telegram_bot_service or TelegramBotService()

    def available_ai_models(self) -> list[str]:
        """Danh sách model chính và dự phòng đã được quản trị chọn trong DB.

        Returns:
            Tên model chính rồi các model dự phòng theo cấu hình, bỏ khoảng trắng, tên rỗng và tên trùng.
        """
        candidates: list[str] = []
        routing = self.setting_service.get_setting_value(SettingKey.WORKSPACE_AI_MODELS, default={})
        if isinstance(routing, dict) and routing.get("primary_model"):
            candidates = [routing["primary_model"], *(routing.get("fallback_models") or [])]
        seen: list[str] = []
        for item in candidates:
            cleaned = str(item or "").strip()
            if cleaned and cleaned not in seen:
                seen.append(cleaned)
        return seen

    def _raw_config(self) -> dict[str, Any]:
        """Đọc cấu hình Trợ lý đã lưu và hợp nhất giá trị mặc định.

        Returns:
            Dict gồm `chatbot_enabled`, `assistant_name`, `assistant_avatar_id`, `launcher_size`,
            `assistant_system_prompt`, `preferred_ai_model`, `ai_daily_token_limit`, `telegram_ai_enabled`,
            `telegram_group_require_mention`, `telegram_group_tool_policy`, `telegram_group_hide_amounts`,
            `telegram_group_reply_in_dm`, `digest_time_slots`, `digest_sections`, `warranty_alert_days`,
            `subscription_default_alert_days`.
        """
        stored = self.setting_service.get_setting_value(SettingKey.WORKSPACE_ASSISTANT_CONFIG, default={})
        raw = stored if isinstance(stored, dict) else {}
        prompt_raw = raw.get("assistant_system_prompt", DEFAULT_ASSISTANT_SYSTEM_PROMPT)
        return {
            "chatbot_enabled": bool(raw.get("chatbot_enabled", True)),
            "assistant_name": str(raw.get("assistant_name") or "").strip()[:80],
            "assistant_avatar_id": (
                str(raw["assistant_avatar_id"]).strip() if raw.get("assistant_avatar_id") else None
            ),
            "launcher_size": (
                str(raw.get("launcher_size"))
                if raw.get("launcher_size") in VALID_LAUNCHER_SIZES
                else str(AssistantLauncherSize.MEDIUM)
            ),
            "assistant_system_prompt": str(prompt_raw or "").strip()[:2000],
            "preferred_ai_model": str(raw.get("preferred_ai_model") or "").strip()[:120],
            "ai_daily_token_limit": (
                int(raw["ai_daily_token_limit"]) if raw.get("ai_daily_token_limit") is not None else None
            ),
            "telegram_ai_enabled": bool(raw.get("telegram_ai_enabled", True)),
            "telegram_group_require_mention": bool(raw.get("telegram_group_require_mention", True)),
            "telegram_group_tool_policy": (
                str(raw.get("telegram_group_tool_policy"))
                if raw.get("telegram_group_tool_policy") in VALID_GROUP_POLICIES
                else str(GroupToolPolicy.OWNER_ONLY)
            ),
            "telegram_group_hide_amounts": bool(raw.get("telegram_group_hide_amounts", False)),
            "telegram_group_reply_in_dm": bool(raw.get("telegram_group_reply_in_dm", False)),
            "digest_time_slots": (
                list(raw["digest_time_slots"])
                if isinstance(raw.get("digest_time_slots"), list) and raw.get("digest_time_slots")
                else list(DEFAULT_DIGEST_TIME_SLOTS)
            ),
            "digest_sections": (
                list(raw["digest_sections"])
                if isinstance(raw.get("digest_sections"), list)
                else list(DEFAULT_DIGEST_SECTIONS)
            ),
            "warranty_alert_days": (
                list(raw["warranty_alert_days"])
                if isinstance(raw.get("warranty_alert_days"), list) and raw.get("warranty_alert_days")
                else list(DEFAULT_WARRANTY_ALERT_DAYS)
            ),
            "subscription_default_alert_days": (
                list(raw["subscription_default_alert_days"])
                if isinstance(raw.get("subscription_default_alert_days"), list)
                and raw.get("subscription_default_alert_days")
                else list(DEFAULT_REMINDER_DAYS_BEFORE)
            ),
        }

    def get_config(self) -> dict[str, Any]:
        """Đọc trọn bộ cấu hình Chatbot AI cho màn Admin.

        Returns:
            Dict gồm `chatbot_enabled`, `assistant_name`, `assistant_avatar`, `launcher_size`,
            `assistant_system_prompt`, `preferred_ai_model`, `ai_daily_token_limit`, `telegram_ai_enabled`,
            `telegram_group_require_mention`, `telegram_group_tool_policy`, `telegram_group_hide_amounts`,
            `telegram_group_reply_in_dm`, `available_ai_models`, `telegram_bot_configured`,
            `telegram_bot_username`, `telegram_bot_url`, `telegram_commands`, `digest_time_slots`,
            `digest_sections`, `available_digest_sections`, `warranty_alert_days`,
            `subscription_default_alert_days`.
        """
        raw = self._raw_config()
        routing = self.setting_service.get_setting_value(SettingKey.WORKSPACE_AI_MODELS, default={})
        raw["preferred_ai_model"] = (
            str(routing.get("primary_model") or "") if isinstance(routing, dict) else ""
        )
        avatar = None
        if raw["assistant_avatar_id"]:
            avatar = self.attachment_service.find_alive_images([raw["assistant_avatar_id"]]).get(
                raw["assistant_avatar_id"]
            )
        bot_info = self.telegram_bot_service.bot_info()
        return {
            "chatbot_enabled": raw["chatbot_enabled"],
            "assistant_name": raw["assistant_name"],
            "assistant_avatar": avatar,
            "launcher_size": raw["launcher_size"],
            "assistant_system_prompt": raw["assistant_system_prompt"],
            "preferred_ai_model": raw["preferred_ai_model"],
            "ai_daily_token_limit": raw["ai_daily_token_limit"],
            "telegram_ai_enabled": raw["telegram_ai_enabled"],
            "telegram_group_require_mention": raw["telegram_group_require_mention"],
            "telegram_group_tool_policy": raw["telegram_group_tool_policy"],
            "telegram_group_hide_amounts": raw["telegram_group_hide_amounts"],
            "telegram_group_reply_in_dm": raw["telegram_group_reply_in_dm"],
            "available_ai_models": self.available_ai_models(),
            "telegram_bot_configured": bool(bot_info.get("configured")),
            "telegram_bot_username": str(bot_info.get("username") or ""),
            "telegram_bot_url": str(bot_info.get("url") or ""),
            "telegram_commands": [dict(item) for item in ASSISTANT_COMMANDS],
            "digest_time_slots": raw["digest_time_slots"],
            "digest_sections": raw["digest_sections"],
            "available_digest_sections": list(DEFAULT_DIGEST_SECTIONS),
            "warranty_alert_days": raw["warranty_alert_days"],
            "subscription_default_alert_days": raw["subscription_default_alert_days"],
        }

    def get_bot_profile(self) -> dict[str, Any]:
        """Thông tin tối giản chỉ đọc cho người dùng Portal hiển thị trên nút & popup chat.

        Returns:
            Dict gồm cờ `chatbot_enabled`, `name`, `avatar`, `launcher_size`, `active_model`
            và `has_custom_policy`.
        """
        cfg = self.get_config()
        models = cfg["available_ai_models"]
        active_model = cfg["preferred_ai_model"] or (models[0] if models else "")
        return {
            "chatbot_enabled": cfg["chatbot_enabled"],
            "name": cfg["assistant_name"],
            "avatar": cfg["assistant_avatar"],
            "launcher_size": cfg["launcher_size"],
            "active_model": active_model,
            "has_custom_policy": bool(cfg["assistant_system_prompt"]),
        }

    def update_config(self, actor: Any, data: dict[str, Any]) -> dict[str, Any]:
        """Kiểm tra chặt chẽ Avatar công khai, Kích thước nút, Model, Policy và lưu cấu hình Bot AI.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Cấu hình Trợ lý sau khi dữ liệu hợp lệ được lưu và giá trị mặc định được phân giải.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        current = self._raw_config()
        payload = dict(data)

        if "preferred_ai_model" in payload:
            model_name = str(payload["preferred_ai_model"] or "").strip()
            allowed_models = self.available_ai_models()
            primary = allowed_models[0] if allowed_models else ""
            if model_name != primary:
                raise ValidationError(
                    "Chọn model chính tại màn hình Model Trợ lý AI.",
                    details={"preferred_ai_model": ["Model chính được quản lý tại cấu hình danh mục model."]},
                )
        # Khóa cũ không còn là nguồn routing, tránh lưu lựa chọn khác với trang model.
        current.pop("preferred_ai_model", None)

        if "assistant_name" in payload:
            current["assistant_name"] = str(payload["assistant_name"] or "").strip()[:80]

        if "assistant_system_prompt" in payload:
            current["assistant_system_prompt"] = str(payload["assistant_system_prompt"] or "").strip()[:2000]

        if "assistant_avatar_id" in payload:
            avatar_id = payload["assistant_avatar_id"]
            if avatar_id:
                img = self.attachment_service.get_image(avatar_id, actor=actor)
                current["assistant_avatar_id"] = str(img.pk)
            else:
                current["assistant_avatar_id"] = None

        if "launcher_size" in payload:
            size = str(payload["launcher_size"] or "").strip()
            if size not in VALID_LAUNCHER_SIZES:
                raise ValidationError(
                    details={"launcher_size": ["Kích thước nút tròn Trợ lý AI không hợp lệ."]}
                )
            current["launcher_size"] = size

        if "ai_daily_token_limit" in payload:
            limit_val = payload["ai_daily_token_limit"]
            current["ai_daily_token_limit"] = int(limit_val) if limit_val is not None else None

        for bool_field in (
            "chatbot_enabled",
            "telegram_ai_enabled",
            "telegram_group_require_mention",
            "telegram_group_hide_amounts",
            "telegram_group_reply_in_dm",
        ):
            if bool_field in payload:
                current[bool_field] = bool(payload[bool_field])

        if "telegram_group_tool_policy" in payload:
            policy = str(payload["telegram_group_tool_policy"] or "").strip()
            if policy not in VALID_GROUP_POLICIES:
                raise ValidationError(
                    details={"telegram_group_tool_policy": ["Chính sách nhóm Telegram không hợp lệ."]}
                )
            current["telegram_group_tool_policy"] = policy

        if "digest_time_slots" in payload:
            current["digest_time_slots"] = self._normalize_slots(payload["digest_time_slots"])

        if "digest_sections" in payload:
            current["digest_sections"] = self._normalize_sections(payload["digest_sections"])

        if "warranty_alert_days" in payload:
            current["warranty_alert_days"] = self._normalize_days(
                payload["warranty_alert_days"], "warranty_alert_days"
            )

        if "subscription_default_alert_days" in payload:
            current["subscription_default_alert_days"] = self._normalize_days(
                payload["subscription_default_alert_days"], "subscription_default_alert_days"
            )

        self.setting_service.set_setting_value(
            SettingKey.WORKSPACE_ASSISTANT_CONFIG,
            current,
            description="Cấu hình Chatbot AI & Lịch bản tin toàn hệ thống.",
            category="assistant",
            is_public=False,
            actor=actor,
        )
        return self.get_config()

    @staticmethod
    def _normalize_slots(raw_slots: Any) -> list[str]:
        """Kiểm và chuẩn hóa các khung giờ bản tin, loại giá trị trùng.

        Args:
            raw_slots: Cấu hình thô các khung giờ gửi bản tin.

        Returns:
            Các khung giờ HH:MM hợp lệ, không trùng và tăng dần; danh sách rỗng bị từ chối.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        if not isinstance(raw_slots, list):
            raise ValidationError(details={"digest_time_slots": ["Định dạng danh sách không hợp lệ."]})
        unique: set[str] = set()
        for item in raw_slots:
            cleaned = str(item or "").strip()
            parts = cleaned.split(":")
            if len(parts) != 2 or not (parts[0].isdigit() and parts[1].isdigit()):
                raise ValidationError(
                    details={
                        "digest_time_slots": [f"Khung giờ '{cleaned}' phải có dạng HH:MM (00:00–23:59)."]
                    }
                )
            hour, minute = int(parts[0]), int(parts[1])
            try:
                time(hour, minute)
            except ValueError as exc:
                raise ValidationError(
                    details={"digest_time_slots": [f"Khung giờ '{cleaned}' không hợp lệ."]}
                ) from exc
            unique.add(f"{hour:02d}:{minute:02d}")
        if not unique:
            raise ValidationError(details={"digest_time_slots": ["Cần ít nhất 1 khung giờ gửi bản tin."]})
        return sorted(unique)

    @staticmethod
    def _normalize_sections(raw_sections: Any) -> list[str]:
        """Kiểm danh sách mục bản tin và giữ thứ tự các mục hợp lệ.

        Args:
            raw_sections: Danh sách thô các mục nội dung của bản tin.

        Returns:
            Các mã mục Digest được hỗ trợ, không trùng và giữ thứ tự xuất hiện đầu tiên.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        if not isinstance(raw_sections, list):
            raise ValidationError(details={"digest_sections": ["Danh sách mục Digest không hợp lệ."]})
        result: list[str] = []
        for item in raw_sections:
            name = str(item or "").strip()
            if name not in ALLOWED_DIGEST_SECTIONS:
                raise ValidationError(
                    details={"digest_sections": [f"Mục Digest '{name}' không được hỗ trợ."]}
                )
            if name not in result:
                result.append(name)
        return result

    @staticmethod
    def _normalize_days(raw_days: Any, field_name: str) -> list[int]:
        """Kiểm và chuẩn hóa danh sách mốc ngày nhắc trước.

        Args:
            raw_days: Danh sách thô các mốc ngày nhắc trước.
            field_name: Tên trường dùng để gắn lỗi hoặc tra metadata.

        Returns:
            Các số ngày nhắc trước từ 0 đến 365, không trùng và giảm dần.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        if not isinstance(raw_days, list):
            raise ValidationError(details={field_name: ["Danh sách số ngày không hợp lệ."]})
        unique: set[int] = set()
        for item in raw_days:
            val = int(item)
            if val < 0 or val > 365:
                raise ValidationError(details={field_name: ["Số ngày nhắc trước phải từ 0 đến 365."]})
            unique.add(val)
        return sorted(unique, reverse=True)
