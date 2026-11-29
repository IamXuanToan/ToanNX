"""Response danh mục cá nhân."""

from rest_framework import serializers

from app.workspace.models.workspace_option import WorkspaceOption


class WorkspaceOptionResponseSerializer(serializers.ModelSerializer[WorkspaceOption]):
    """Thông tin danh mục cá nhân, không chứa dữ liệu nhạy cảm."""

    class Meta:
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
