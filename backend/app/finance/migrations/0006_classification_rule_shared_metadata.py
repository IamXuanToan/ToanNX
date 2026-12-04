"""Đổi mô tả owner thành nguồn tạo của danh mục dùng chung; SQL không đổi cấu trúc."""

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    """Cập nhật state help_text, giữ nguyên FK và dữ liệu hiện có."""

    dependencies = [
        ("finance", "0005_backfill_invoice_types"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AlterField(
            model_name="classificationrule",
            name="owner",
            field=models.ForeignKey(
                db_comment="Chủ",
                help_text="Người tạo ban đầu; quyền thao tác theo danh mục dùng chung.",
                on_delete=django.db.models.deletion.CASCADE,
                related_name="finance_rules",
                to=settings.AUTH_USER_MODEL,
                verbose_name="Chủ",
            ),
        ),
    ]
