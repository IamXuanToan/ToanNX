"""Validate tạo danh mục dùng chung, owner_id là đầu vào tương thích cũ."""

from rest_framework import serializers

from app.core.serializers.core_validate_serializer import CoreValidateSerializer
from app.workspace.models.workspace_option import WorkspaceOption


class WorkspaceOptionCreateValidateSerializer(CoreValidateSerializer):
    """Tên có thể sửa, ngữ nghĩa được khóa từ lúc tạo."""

    name = serializers.CharField(max_length=100)
    is_active = serializers.BooleanField(required=False)
    sort_order = serializers.IntegerField(required=False, min_value=0, max_value=9999)
    kind = serializers.ChoiceField(choices=WorkspaceOption.Kind.choices)
    semantic_code = serializers.CharField(required=False, allow_blank=True, max_length=32)

    owner_id = serializers.UUIDField(
        required=False,
        allow_null=True,
        help_text="Đầu vào tương thích cũ; danh mục dùng chung ghi nhận người tạo hiện tại.",
    )
