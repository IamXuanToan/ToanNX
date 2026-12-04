"""API cấu hình hệ thống: /system/settings và /system/settings/{id}.

GET    /system/settings?search=&category=&is_public=&ordering=&page=&page_size=
POST   /system/settings
GET    /system/settings/{id}
PATCH  /system/settings/{id}
Không hỗ trợ DELETE hoặc xóa hàng loạt cấu hình nội bộ.
GET    /system/settings/{id}/history
"""

from app.core.views.core_model_view_set import CoreModelViewSet
from app.system.filters.setting_filter import SettingFilter
from app.system.models.setting import Setting
from app.system.permissions.setting_permission import SettingPermission
from app.system.serializers.responses.setting_response_serializer import (
    SettingResponseSerializer,
)
from app.system.serializers.validates.setting_create_validate_serializer import (
    SettingCreateValidateSerializer,
)
from app.system.serializers.validates.setting_update_validate_serializer import (
    SettingUpdateValidateSerializer,
)
from app.system.services.setting_service import SettingService
from app.system.types.permission_rule import DENY, permission_rule


class SettingViewSet(CoreModelViewSet[Setting]):
    """Xem và chỉnh sửa cấu hình nội bộ; cấm xóa kể cả quản trị viên."""

    service_class = SettingService
    filterset_class = SettingFilter
    search_fields = ("key", "description", "category")
    ordering_fields = ("key", "category", "created_at", "updated_at", "is_public")
    ordering = ("category", "key")
    list_serializer_class = SettingResponseSerializer
    detail_serializer_class = SettingResponseSerializer
    create_serializer_class = SettingCreateValidateSerializer
    update_serializer_class = SettingUpdateValidateSerializer
    history_enabled = True
    bulk_delete_enabled = False
    http_method_names = ["get", "post", "patch", "head", "options"]
    action_permissions = {
        "list": permission_rule(SettingPermission.SETTING_READ),
        "retrieve": permission_rule(SettingPermission.SETTING_READ),
        "create": permission_rule(SettingPermission.SETTING_CREATE),
        "partial_update": permission_rule(SettingPermission.SETTING_UPDATE),
        "destroy": DENY,
        "bulk_delete": DENY,
        "history": permission_rule(SettingPermission.SETTING_READ),
    }
