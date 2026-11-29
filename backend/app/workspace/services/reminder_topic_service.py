"""Nghiệp vụ Chủ đề nhắc việc (mặc định hệ thống + cá nhân)."""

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
        """Khởi tạo repository chủ đề nhắc việc."""
        super().__init__(repository or ReminderTopicRepository())

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> ReminderTopic:
        """Tạo chủ đề dùng chung, giữ người tạo để truy vết."""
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
        """Sửa chủ đề dùng chung sau khi API đã kiểm quyền UPDATE."""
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
        """Xóa chủ đề dùng chung sau khi API đã kiểm quyền DELETE."""
        topic = self.get_for_write(actor, pk)
        self.repository.delete(topic, actor=actor)

    def resolve_for_actor(self, actor: Any, topic_name: str) -> ReminderTopic | None:
        """Tìm chủ đề theo tên cho AI tool; trả None nếu không khớp."""
        return self.repository.find_by_name_for_actor(actor.pk, topic_name)
