"""Repository thiết bị nhận push."""

from typing import Any

from django.db.models import QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.system.models.push_device import PushDevice


class PushDeviceRepository(CoreRepository[PushDevice]):
    """Truy cập dữ liệu PushDevice."""

    model = PushDevice

    def active_for_users(self, user_ids: list[Any]) -> QuerySet[PushDevice]:
        """Lọc thiết bị còn hoạt động của lô người nhận do dispatcher cung cấp.

        Args:
            user_ids: ID người nhận của một lô, caller chịu trách nhiệm giới hạn kích thước.

        Returns:
            Queryset chưa thực thi, bỏ thiết bị đã xóa mềm hoặc đã tắt.
        """
        return self.get_queryset().filter(user_id__in=user_ids, is_active=True)
