"""CRUD liên kết rút gọn.

GET    /utilities/short-links?search=&status=ACTIVE,EXPIRED&owner=&ordering=&page=&page_size=
GET    /utilities/short-links/stats           (chỉ thống kê của chính người gọi)
POST   /utilities/short-links
GET    /utilities/short-links/{id}
PATCH  /utilities/short-links/{id}
DELETE /utilities/short-links/{id}            (xóa mềm)
POST   /utilities/short-links/bulk-update     (`ids`, `status`)
POST   /utilities/short-links/bulk-delete     (`ids`)
GET    /utilities/short-links/{id}/history
"""

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.request import Request

from app.core.constants.cache_control import PRIVATE_CACHE_CONTROL
from app.core.responses.core_response import CoreResponse
from app.core.views.core_model_view_set import CoreModelViewSet
from app.system.types.permission_rule import permission_rule
from app.utilities.constants.utilities_rate_limit_key import UtilitiesRateLimitKey
from app.utilities.filters.short_link_filter import ShortLinkFilter
from app.utilities.models.short_link import ShortLink
from app.utilities.permissions.short_link_permission import ShortLinkPermission as P
from app.utilities.serializers.responses.short_link_detail_response_serializer import (
    ShortLinkDetailResponseSerializer,
)
from app.utilities.serializers.responses.short_link_list_response_serializer import (
    ShortLinkListResponseSerializer,
)
from app.utilities.serializers.responses.short_link_stats_response_serializer import (
    ShortLinkStatsResponseSerializer,
)
from app.utilities.serializers.validates.short_link_bulk_update_validate_serializer import (
    ShortLinkBulkUpdateValidateSerializer,
)
from app.utilities.serializers.validates.short_link_create_validate_serializer import (
    ShortLinkCreateValidateSerializer,
)
from app.utilities.serializers.validates.short_link_update_validate_serializer import (
    ShortLinkUpdateValidateSerializer,
)
from app.utilities.services.short_link_service import ShortLinkService


class ShortLinkViewSet(CoreModelViewSet[ShortLink]):
    """Link của chính mình; có `manage_all` thì thấy của mọi người (vẫn cần quyền action)."""

    service_class = ShortLinkService
    service: ShortLinkService
    filterset_class = ShortLinkFilter
    search_fields = ("name", "slug", "destination_url")
    ordering_fields = (
        "name",
        "slug",
        "created_at",
        "updated_at",
        "expires_at",
        "status",
        "clicks_count",
        "visitors_count",
        "last_accessed_at",
    )
    ordering = ("-created_at", "-pk")
    list_serializer_class = ShortLinkListResponseSerializer
    detail_serializer_class = ShortLinkDetailResponseSerializer
    create_serializer_class = ShortLinkCreateValidateSerializer
    update_serializer_class = ShortLinkUpdateValidateSerializer
    bulk_update_serializer_class = ShortLinkBulkUpdateValidateSerializer
    bulk_delete_enabled = True
    history_enabled = True
    action_rate_limits = {"create": UtilitiesRateLimitKey.SHORT_LINK_CREATE}
    action_permissions = {
        "list": permission_rule(P.READ),
        "retrieve": permission_rule(P.READ),
        "create": permission_rule(P.CREATE),
        "partial_update": permission_rule(P.UPDATE),
        "destroy": permission_rule(P.DELETE),
        "bulk_update": permission_rule(P.UPDATE),
        "bulk_delete": permission_rule(P.DELETE),
        "history": permission_rule(P.READ),
        "stats": permission_rule(P.READ),
    }

    @extend_schema(responses=ShortLinkStatsResponseSerializer)
    @action(detail=False, methods=["get"], pagination_class=None, filter_backends=[])
    def stats(self, request: Request) -> CoreResponse:
        """Trả tổng và top link của chính người gọi, không nhận phạm vi owner từ query.

        Args:
            request: Request đã được kiểm quyền đọc link; manage_all không mở rộng thống kê Portal.

        Returns:
            Envelope thống kê cá nhân không phân trang, không cache riêng tư ở trình duyệt/proxy.
        """
        stats = self.service.personal_stats(self.get_actor(request))
        response = CoreResponse(ShortLinkStatsResponseSerializer(stats).data)
        response["Cache-Control"] = PRIVATE_CACHE_CONTROL
        return response
