"""Đo số truy vấn cây thư mục và annotation số tệp khi serialize."""

from typing import Any

import pytest
from django.utils import timezone

from app.system.models.attachment import Attachment
from app.system.models.attachment_folder import AttachmentFolder
from app.system.repositories.attachment_folder_repository import AttachmentFolderRepository
from app.system.serializers.responses.attachment_folder_response_serializer import (
    AttachmentFolderResponseSerializer,
)

pytestmark = pytest.mark.django_db


def test_folder_counts_are_loaded_once_and_serialization_has_no_queries(
    user: Any, django_assert_num_queries: Any
) -> None:
    """Số tệp loại bản ghi xóa mềm; tăng số thư mục không gây N+1 khi serialize.

    Args:
        user: Chủ cây và các tệp metadata giả, không tạo nội dung storage.
        django_assert_num_queries: Bộ đếm SQL của pytest-django.
    """
    folders = [
        AttachmentFolder.objects.create(name=f"QA query {index}", created_by=user) for index in range(4)
    ]
    for index, folder in enumerate(folders):
        for deleted in (False, True):
            Attachment.objects.create(
                original_name=f"qa-query-{index}-{deleted}.csv",
                file=f"qa-query/{index}-{deleted}.csv",
                content_type="text/csv",
                size=10,
                created_by=user,
                folder=folder,
                deleted_at=timezone.now() if deleted else None,
            )
    with django_assert_num_queries(1):
        rows = list(
            AttachmentFolderRepository().get_queryset().filter(pk__in=[folder.pk for folder in folders])
        )
    with django_assert_num_queries(0):
        data = AttachmentFolderResponseSerializer(rows, many=True).data
    assert len(data) == 4
    assert all(row["file_count"] == 1 for row in data)
