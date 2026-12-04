"""Repository danh mục dùng chung và các tham chiếu còn sống."""

from typing import Any

from app.core.repositories.core_repository import CoreRepository
from app.workspace.models.asset import Asset
from app.workspace.models.subscription import Subscription
from app.workspace.models.vault_item import VaultItem
from app.workspace.models.workspace_option import WorkspaceOption


class WorkspaceOptionRepository(CoreRepository[WorkspaceOption]):
    """Truy cập danh mục chưa xóa mềm."""

    model = WorkspaceOption

    def references(self, pk: Any, limit: int = 1001) -> list[tuple[str, str, Any]]:
        """Lấy tham chiếu còn sống theo thứ tự model/field/PK ổn định.

        Args:
            pk: UUID danh mục nguồn.
            limit: Số tham chiếu tối đa trả về; caller dùng ngưỡng để chia lô hoặc từ chối.

        Returns:
            Bộ ba resource, tên field và UUID bản ghi, tối đa limit mục.
        """
        result: list[tuple[str, str, Any]] = []
        for resource, model, fields in (
            ("asset", Asset, ("brand", "category", "status", "purchase_channel", "warranty_type")),
            ("subscription", Subscription, ("category", "payment_method")),
            ("vault_item", VaultItem, ("category",)),
        ):
            for field in fields:
                rows = (
                    model.objects.filter(deleted_at__isnull=True, **{f"{field}_ref_id": pk})
                    .order_by("pk")
                    .values_list("pk", flat=True)[: limit - len(result)]
                )
                result.extend((resource, field, row) for row in rows)
                if len(result) >= limit:
                    return result
        return result

    def reference_count(self, pk: Any) -> int:
        """Đếm tham chiếu ở mọi tài nguyên còn sống, không giới hạn người tạo.

        Args:
            pk: UUID danh mục nguồn.

        Returns:
            Tổng tham chiếu qua các field thiết bị, dịch vụ và két sắt.
        """
        return sum(
            model.objects.filter(deleted_at__isnull=True, **{f"{field}_ref_id": pk}).count()
            for model, fields in (
                (Asset, ("brand", "category", "status", "purchase_channel", "warranty_type")),
                (Subscription, ("category", "payment_method")),
                (VaultItem, ("category",)),
            )
            for field in fields
        )
