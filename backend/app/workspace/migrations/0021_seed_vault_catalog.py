"""Lưu phân loại Két sắt mẫu vào DB thay cho lựa chọn enum tự ghép."""

from typing import Any

from django.conf import settings
from django.db import migrations


def seed_vault_catalog(apps: Any, schema_editor: Any) -> None:
    """Bổ sung mục chưa từng tồn tại, giữ tùy chỉnh và trạng thái xóa hiện có."""
    alias = schema_editor.connection.alias
    user = apps.get_model(settings.AUTH_USER_MODEL)
    owner = user.objects.using(alias).order_by("date_joined", "pk").first()
    if owner is None:
        return
    option = apps.get_model("workspace", "WorkspaceOption")
    choices = (
        ("SERVER", "Máy chủ / SSH"),
        ("API_KEY", "API Key"),
        ("ACCOUNT", "Tài khoản"),
        ("SNIPPET", "Đoạn mã / Khóa"),
        ("ENV_CONFIG", "Cấu hình ENV"),
        ("OTHER", "Khác"),
    )
    for order, (code, name) in enumerate(choices):
        existing = option.objects.using(alias).filter(kind="VAULT_CATEGORY")
        if existing.filter(semantic_code=code).exists():
            continue
        if existing.filter(name__iexact=name, deleted_at__isnull=True).exists():
            continue
        option.objects.using(alias).create(
            owner_id=owner.pk,
            kind="VAULT_CATEGORY",
            name=name,
            semantic_code=code,
            sort_order=order,
        )


class Migration(migrations.Migration):
    """Không xóa danh mục khi rollback vì có thể đã được sử dụng hoặc sửa."""

    dependencies = [("workspace", "0020_seed_asset_catalogs")]
    operations = [migrations.RunPython(seed_vault_catalog, migrations.RunPython.noop)]
