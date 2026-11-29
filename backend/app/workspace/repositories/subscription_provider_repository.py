"""Repository nhà cung cấp."""

from typing import Any

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.subscription import Subscription
from app.workspace.models.subscription_provider import SubscriptionProvider


class SubscriptionProviderRepository(CoreRepository[SubscriptionProvider]):
    """Truy cập danh mục chưa xóa mềm."""

    model = SubscriptionProvider

    def reference_ids(self, pk: Any, limit: int = 1001) -> list[Any]:
        """Dịch vụ còn sống dùng nhà cung cấp, đọc tối đa một lô."""
        return list(
            Subscription.objects.filter(deleted_at__isnull=True, provider_ref_id=pk)
            .order_by("pk")
            .values_list("pk", flat=True)[:limit]
        )

    def reference_count(self, pk: Any) -> int:
        """Số tài nguyên còn sống đang tham chiếu."""
        return Subscription.objects.filter(deleted_at__isnull=True, provider_ref_id=pk).count()
