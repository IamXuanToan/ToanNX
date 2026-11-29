"""Cấu hình avatar riêng cho nút góp ý công khai."""

from typing import Any

from django.db import migrations


def seed_feedback_config(apps: Any, schema_editor: Any) -> None:
    """Thêm cấu hình mặc định, không ghi đè lựa chọn đã lưu."""
    setting = apps.get_model("system", "Setting")
    setting.objects.get_or_create(
        key="public_feedback_config",
        deleted_at=None,
        defaults={
            "value": {"avatar_id": None},
            "category": "public_pages",
            "is_public": False,
            "description": "Ảnh đại diện nút góp ý/báo lỗi trên trang công khai và liên kết rút gọn.",
        },
    )


class Migration(migrations.Migration):
    """Seed có thể hoàn tác mà không xóa cấu hình người dùng."""

    dependencies = [("system", "0015_language_emailtemplatetranslation_and_more")]
    operations = [migrations.RunPython(seed_feedback_config, migrations.RunPython.noop)]
