"""Truy cập dữ liệu thư mục logic và số file còn tồn tại."""

import hashlib
from typing import Any

from django.db import connection
from django.db.models import Count, Q, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.system.models.attachment_folder import AttachmentFolder


class AttachmentFolderRepository(CoreRepository[AttachmentFolder]):
    """Repository thư mục, không truy cập filesystem."""

    model = AttachmentFolder

    def get_queryset(self) -> QuerySet[AttachmentFolder]:
        """Nạp sẵn người tạo và đếm các tệp chưa xóa trực tiếp trong thư mục.

        Returns:
            Queryset thư mục còn sống có annotation file_count.
        """
        return (
            super()
            .get_queryset()
            .select_related("created_by")
            .annotate(file_count=Count("files", filter=Q(files__deleted_at__isnull=True)))
        )

    def lock_tree(self, owner_id: Any) -> None:
        """Khóa transaction theo chủ để tuần tự hóa đổi cây và gán tệp.

        Args:
            owner_id: Chủ cây dùng để dẫn xuất khóa advisory, kể cả cây rỗng.
        """
        key = int.from_bytes(
            hashlib.blake2b(str(owner_id).encode(), digest_size=8).digest(), "big", signed=True
        )
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(%s)", [key])

    def descendants(self, folder_id: Any) -> list[AttachmentFolder]:
        """Nạp hậu duệ còn sống theo thứ tự khóa ổn định.

        Args:
            folder_id: ID gốc nhánh, không nằm trong kết quả.

        Returns:
            Danh sách hậu duệ có người tạo và số tệp trực tiếp.
        """
        return list(self.get_queryset().filter(ancestor_ids__contains=[folder_id]).order_by("pk"))

    def name_exists(self, owner_id: Any, name: str, parent_id: Any, exclude_id: Any = None) -> bool:
        """Kiểm tên không phân biệt hoa thường trong cùng cha và cùng chủ.

        Args:
            owner_id: Chủ của cây.
            name: Tên cần kiểm.
            parent_id: Cha hoặc None cho thư mục gốc.
            exclude_id: ID đang sửa cần loại trừ, mặc định không loại.

        Returns:
            True khi đã có thư mục chưa xóa trùng tên.
        """
        queryset = AttachmentFolder.objects.alive().filter(
            created_by_id=owner_id, name__iexact=name, parent_id=parent_id
        )
        if exclude_id is not None:
            queryset = queryset.exclude(pk=exclude_id)
        return queryset.exists()
