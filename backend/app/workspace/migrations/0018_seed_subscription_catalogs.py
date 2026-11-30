"""Bổ sung danh mục dịch vụ mặc định có thể chỉnh sửa như mục thông thường."""

from django.conf import settings
from django.db import migrations


def seed_catalogs(apps, schema_editor):
    """Không ghi đè tên/cờ sử dụng của danh mục đã được người dùng chỉnh sửa."""
    alias = schema_editor.connection.alias
    user = apps.get_model(settings.AUTH_USER_MODEL)
    owner = user.objects.using(alias).order_by("date_joined", "pk").first()
    if owner is None:
        return
    option = apps.get_model("workspace", "WorkspaceOption")
    categories = (
        ("DOMAIN", "Tên miền"),
        ("HOSTING_VPS", "Hosting / VPS"),
        ("SAAS_TOOL", "Công cụ SaaS / AI"),
        ("ENTERTAINMENT", "Giải trí"),
        ("TELECOM", "Viễn thông / Internet"),
        ("OTHER", "Khác"),
    )
    for code, name in categories:
        if (
            not option.objects.using(alias)
            .filter(kind="SUBSCRIPTION_CATEGORY", semantic_code=code, deleted_at__isnull=True)
            .exists()
        ):
            option.objects.using(alias).create(
                owner_id=owner.pk, kind="SUBSCRIPTION_CATEGORY", semantic_code=code, name=name
            )
    for name in ("Tiền mặt", "Chuyển khoản"):
        if (
            not option.objects.using(alias)
            .filter(kind="PAYMENT_METHOD", name__iexact=name, deleted_at__isnull=True)
            .exists()
        ):
            option.objects.using(alias).create(owner_id=owner.pk, kind="PAYMENT_METHOD", name=name)


class Migration(migrations.Migration):
    """Chỉ thêm dữ liệu thiếu; rollback không xóa danh mục có thể đã được sử dụng."""

    dependencies = [("workspace", "0017_subscription_payment_method_ref_and_more")]
    operations = [migrations.RunPython(seed_catalogs, migrations.RunPython.noop)]
