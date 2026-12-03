"""CRUD và phân giải chủ đề nhắc việc dùng chung; quyền thao tác do API kiểm tra."""

import unicodedata
from typing import Any
from uuid import uuid4

from django.db import transaction
from django.utils.text import slugify

from app.core.constants.error_codes import ErrorCode
from app.core.exceptions.conflict_error import ConflictError
from app.core.services.core_crud_service import CoreCrudService
from app.workspace.models.reminder_topic import ReminderTopic
from app.workspace.permissions.reminder_topic_permission import ReminderTopicPermission
from app.workspace.repositories.reminder_topic_repository import ReminderTopicRepository


class ReminderTopicService(CoreCrudService[ReminderTopic, ReminderTopicRepository]):
    """CRUD chủ đề dùng chung, kiểm quyền thao tác tại API."""

    repository_class = ReminderTopicRepository
    # Danh mục dùng chung; owner chỉ là thông tin nguồn tạo cũ.
    owner_field = None
    manage_all_permission = ReminderTopicPermission.MANAGE_ALL.code

    def __init__(self, repository: ReminderTopicRepository | None = None) -> None:
        """Khởi tạo phụ thuộc dữ liệu chủ đề.

        Args:
            repository: Repository tùy chọn cho kiểm thử hoặc luồng dùng chung.
        """
        super().__init__(repository or ReminderTopicRepository())

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> ReminderTopic:
        """Tạo chủ đề dùng chung, giữ người tạo và sinh code khi chưa được cấp.

        Args:
            actor: Người tạo, chỉ ghi nguồn tạo/audit.
            data: Dữ liệu tên/màu/thứ tự đã được serializer kiểm tra.

        Returns:
            Chủ đề đã lưu trong transaction và ghi lịch sử.

        Raises:
            ConflictError: Khi vi phạm ràng buộc tên; chi tiết lỗi gắn đúng field name.
        """
        payload = dict(data)
        payload["name"] = str(payload["name"]).strip()
        if not payload.get("code"):
            ascii_name = (
                unicodedata.normalize("NFKD", payload["name"]).encode("ascii", "ignore").decode("ascii")
            )
            base_slug = slugify(ascii_name)[:48] or "topic"
            payload["code"] = f"{base_slug}-{uuid4().hex[:6]}"
        payload["is_system"] = False
        payload["owner"] = actor
        try:
            return super().create(actor, payload)
        except ConflictError as exc:
            if exc.code != ErrorCode.CONFLICT:
                raise
            raise ConflictError(
                "Tên chủ đề đã tồn tại.", details={"name": ["Chủ đề này đã tồn tại."]}
            ) from exc

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> ReminderTopic:
        """Khóa và sửa chủ đề dùng chung sau khi API đã kiểm quyền UPDATE.

        Args:
            actor: Người sửa, được dùng để ghi audit/lịch sử.
            pk: UUID chủ đề, không cần trùng người tạo.
            data: Các trường được serializer cho phép cập nhật.

        Returns:
            Chủ đề sau cập nhật trong transaction.

        Raises:
            NotFoundError: Khi không còn chủ đề tương ứng.
            ConflictError: Khi tên vi phạm ràng buộc hiện có.
        """
        topic = self.get_for_write(actor, pk)
        payload = dict(data)
        if "name" in payload:
            payload["name"] = str(payload["name"]).strip()
        try:
            return self.repository.update(topic, actor=actor, **payload)
        except ConflictError as exc:
            if exc.code != ErrorCode.CONFLICT:
                raise
            raise ConflictError(
                "Tên chủ đề đã tồn tại.", details={"name": ["Chủ đề này đã tồn tại."]}
            ) from exc

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Xóa mềm chủ đề sau khi API đã kiểm quyền DELETE.

        Args:
            actor: Người xóa, được dùng để ghi audit/lịch sử.
            pk: UUID chủ đề cần xóa, không giới hạn theo nguồn tạo.

        Raises:
            NotFoundError: Khi chủ đề không còn tồn tại.
        """
        topic = self.get_for_write(actor, pk)
        self.repository.delete(topic, actor=actor)

    def resolve_for_actor(self, actor: Any, topic_name: str) -> ReminderTopic | None:
        """Phân giải tên danh mục dùng chung cho tool Trợ lý của người dùng.

        Args:
            actor: Caller được truyền theo contract; dữ liệu Nhắc việc vẫn lọc owner ở service riêng.
            topic_name: Tên/cụm từ chủ đề cần tìm.

        Returns:
            Chủ đề khớp hoặc None khi không có kết quả.
        """
        return self.repository.find_by_name_for_actor(actor.pk, topic_name)
