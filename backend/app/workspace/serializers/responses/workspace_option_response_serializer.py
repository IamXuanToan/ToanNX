"""Response danh mục dùng chung; owner_id chỉ ghi nhận nguồn tạo."""

from rest_framework import serializers

from app.workspace.models.workspace_option import WorkspaceOption


class WorkspaceOptionResponseSerializer(serializers.ModelSerializer[WorkspaceOption]):
    """Thông tin danh mục dùng chung theo quyền, không giới hạn owner của caller."""

    class Meta:
        """Các field công khai trong API danh mục; không cho ghi qua response serializer."""

        model = WorkspaceOption
        fields = (
            "id",
            "owner_id",
            "name",
            "is_active",
            "sort_order",
            "kind",
            "semantic_code",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields
