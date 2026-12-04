"""Service quản lý cấu hình hệ thống (Setting)."""

from typing import Any
from uuid import UUID

from django.db import transaction

from app.core.exceptions.app_exception import AppException
from app.core.exceptions.validation_error import ValidationError
from app.core.services.core_crud_service import CoreCrudService
from app.core.utils.url import build_absolute_url
from app.system.constants.public_feedback_defaults import (
    PUBLIC_FEEDBACK_DEFAULT_LAUNCHER_SIZE,
    PUBLIC_FEEDBACK_LAUNCHER_SIZES,
)
from app.system.constants.setting_cache import (
    PUBLIC_SETTING_CACHE_NAMESPACE,
    PUBLIC_SETTING_CACHE_TTL_SECONDS,
)
from app.system.constants.setting_key import SettingKey
from app.system.models.setting import Setting
from app.system.permissions.setting_permission import SettingPermission
from app.system.repositories.setting_repository import SettingRepository
from app.system.services.attachment_service import AttachmentService


class SettingService(CoreCrudService[Setting, SettingRepository]):
    """Service xử lý nghiệp vụ cấu hình hệ thống."""

    repository_class = SettingRepository
    manage_all_permission = SettingPermission.SETTING_UPDATE.code
    public_cache_namespace = PUBLIC_SETTING_CACHE_NAMESPACE

    def __init__(self, repository: SettingRepository | None = None) -> None:
        """Khởi tạo service với SettingRepository.

        Args:
            repository: Repository của Setting (nếu None sẽ tự khởi tạo).
        """
        super().__init__(repository or SettingRepository())
        self.attachment_service = AttachmentService()

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> Setting:
        """Xác thực cấu hình có ảnh trước khi tạo.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Bản ghi Setting sau khi thao tác được lưu thành công.
        """
        fields = dict(data)
        self._validate_setting(actor, fields.get("key"), fields)
        return super().create(actor, fields)

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> Setting:
        """Ảnh FAB chỉ được gán từ file ảnh công khai người sửa có quyền đọc.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            pk: Khóa chính bản ghi cần xử lý.
            data: Dữ liệu nghiệp vụ đã được caller chuẩn bị cho thao tác.

        Returns:
            Bản ghi Setting sau khi thao tác được lưu thành công.
        """
        current = self.repository.get_for_update(pk)
        fields = dict(data)
        self._validate_setting(actor, current.key, fields)
        return super().update(actor, pk, fields)

    def _validate_setting(self, actor: Any, key: str | None, fields: dict[str, Any]) -> None:
        """Không xuất ID hoặc dữ liệu cấu hình thô ra API công khai.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            key: Khóa cấu hình hoặc cache cần tra cứu.
            fields: Bản đồ trường cần kiểm tra, chuẩn hóa hoặc áp dụng vào bản ghi.

        Raises:
            ValidationError: Đầu vào không đáp ứng các quy tắc kiểm tra của thao tác.
        """
        if key in (SettingKey.WORKSPACE_ASSISTANT_CONFIG, SettingKey.WORKSPACE_AI_MODELS):
            fields["is_public"] = False
            return
        if key == SettingKey.WORKSPACE_AI_TIMEOUT_SECONDS:
            value = fields.get("value")
            if "value" in fields and (
                isinstance(value, bool) or not isinstance(value, (int, float)) or not 1 <= value <= 90
            ):
                raise ValidationError(details={"value": ["Thời gian chờ AI phải từ 1 đến 90 giây."]})
            fields["is_public"] = False
            return
        if key != SettingKey.PUBLIC_FEEDBACK_CONFIG:
            return
        fields["is_public"] = False
        if "value" not in fields:
            return
        value = fields["value"]
        if not isinstance(value, dict) or set(value) - {"avatar_id", "launcher_size"}:
            raise ValidationError(details={"value": ["Cấu hình chỉ nhận avatar_id và launcher_size."]})
        if "launcher_size" in value and value["launcher_size"] not in PUBLIC_FEEDBACK_LAUNCHER_SIZES:
            raise ValidationError(details={"value": ["Kích thước nút phải là sm, md hoặc lg."]})
        avatar_id = value.get("avatar_id")
        if avatar_id:
            try:
                UUID(str(avatar_id))
            except (ValueError, TypeError) as exc:
                raise ValidationError(details={"value": ["avatar_id phải là UUID hợp lệ."]}) from exc
            image = self.attachment_service.get_image(avatar_id, actor=actor)
            fields["value"] = {**value, "avatar_id": str(image.pk)}

    def get_setting_value(self, key: str, default: Any = None) -> Any:
        """Lấy giá trị của một khóa cấu hình.

        Args:
            key: Khóa cấu hình (vd: auth_google_enabled).
            default: Giá trị mặc định.

        Returns:
            Giá trị JSON hoặc default.
        """
        return self.repository.get_value(key, default=default)

    @transaction.atomic
    def set_setting_value(
        self,
        key: str,
        value: Any,
        *,
        description: str = "",
        category: str = "general",
        is_public: bool = False,
        actor: Any = None,
    ) -> Setting:
        """Thiết lập giá trị cho một khóa cấu hình và làm mới cache công khai sau commit.

        Args:
            key: Khóa cấu hình.
            value: Giá trị mới.
            description: Mô tả.
            category: Nhóm cấu hình.
            is_public: Cờ công khai.
            actor: Người thực hiện cập nhật.

        Returns:
            Bản ghi Setting.
        """
        updated = self.repository.set_value(
            key=key,
            value=value,
            description=description,
            category=category,
            is_public=is_public,
            actor=actor,
        )
        self.invalidate_public_cache()
        return updated

    def is_social_login_enabled(self, provider: str) -> bool:
        """Kiểm tra phương thức đăng nhập mạng xã hội có đang được bật hay không.

        Args:
            provider: Tên provider ('google' hoặc 'github').

        Returns:
            True nếu đang cho phép, False nếu quản trị viên tạm khóa.
        """
        # Mặc định True nếu chưa có cấu hình trong DB
        val = self.get_setting_value(SettingKey.social_login(provider), default=True)
        return bool(val)

    def get_public_settings(self) -> dict[str, Any]:
        """Lấy danh sách các giá trị cấu hình được phép đọc công khai (Redis TTL 600s).

        Returns:
            Dictionary dạng {key: value}.
        """
        version = self.cache_service.namespace_version(PUBLIC_SETTING_CACHE_NAMESPACE)
        cache_key = None if version is None else f"{PUBLIC_SETTING_CACHE_NAMESPACE}:{version}:all"
        cached = self.cache_service.get_json(cache_key) if cache_key else None
        if isinstance(cached, dict):
            return cached

        records = self.repository.find_public_settings()
        result: dict[str, Any] = {}
        for record in records:
            if record.key != SettingKey.PUBLIC_FEEDBACK_CONFIG:
                result[record.key] = record.value
        config = self.repository.get_value(SettingKey.PUBLIC_FEEDBACK_CONFIG, {})
        launcher_size = config.get("launcher_size") if isinstance(config, dict) else None
        result[SettingKey.PUBLIC_FEEDBACK_LAUNCHER_SIZE] = (
            launcher_size
            if launcher_size in PUBLIC_FEEDBACK_LAUNCHER_SIZES
            else PUBLIC_FEEDBACK_DEFAULT_LAUNCHER_SIZE
        )
        avatar_url = None
        if isinstance(config, dict) and config.get("avatar_id"):
            try:
                image = self.attachment_service.get_image(config["avatar_id"])
                avatar_url = build_absolute_url(image.file.url)
            except AppException:
                # Ảnh đã xóa/chuyển riêng tư: dùng biểu tượng mặc định.
                avatar_url = None
        result[SettingKey.PUBLIC_FEEDBACK_AVATAR_URL] = avatar_url
        # Đảm bảo các cờ auth luôn có giá trị boolean mặc định
        for key in (SettingKey.AUTH_GOOGLE_ENABLED, SettingKey.AUTH_GITHUB_ENABLED):
            result.setdefault(key.value, True)
        result.setdefault(
            SettingKey.SUPPORTED_LANGUAGES.value,
            [
                {"code": "vi", "name": "Tiếng Việt"},
                {"code": "en", "name": "English"},
            ],
        )
        if cache_key:
            self.cache_service.set_json(cache_key, result, PUBLIC_SETTING_CACHE_TTL_SECONDS)
        return result
