"""Lưu danh mục thiết bị mẫu vào DB thay cho lựa chọn enum tự ghép ở frontend."""

from django.conf import settings
from django.db import migrations


def seed_asset_catalogs(apps, schema_editor):
    """Chỉ thêm mã chưa từng có; không khôi phục mục đã xóa hoặc sửa tên/trạng thái của người dùng."""
    alias = schema_editor.connection.alias
    user = apps.get_model(settings.AUTH_USER_MODEL)
    owner = user.objects.using(alias).order_by("date_joined", "pk").first()
    if owner is None:
        return
    option = apps.get_model("workspace", "WorkspaceOption")
    catalogs = {
        "ASSET_CATEGORY": (
            ("LAPTOP", "Laptop"),
            ("PHONE", "Điện thoại"),
            ("TABLET", "Máy tính bảng"),
            ("MONITOR", "Màn hình"),
            ("PERIPHERAL", "Phụ kiện"),
            ("AUDIO", "Âm thanh"),
            ("NETWORK", "Thiết bị mạng"),
            ("CAMERA", "Máy ảnh"),
            ("OTHER", "Khác"),
        ),
        "ASSET_STATUS": (
            ("IN_USE", "Đang dùng"),
            ("BACKUP", "Dự phòng"),
            ("IN_WARRANTY", "Đang bảo hành"),
            ("IN_REPAIR", "Đang sửa chữa"),
            ("SOLD", "Đã bán"),
            ("BROKEN", "Đã hỏng"),
        ),
        "ASSET_PURCHASE_CHANNEL": (
            ("OFFICIAL_STORE", "Hãng chính thức"),
            ("RETAILER", "Đại lý / Cửa hàng"),
            ("ECOMMERCE", "Sàn TMĐT"),
            ("SECOND_HAND", "Mua lại / Cũ"),
            ("COMPANY", "Công ty cấp"),
            ("GIFT", "Được tặng"),
        ),
        "ASSET_WARRANTY_TYPE": (
            ("MANUFACTURER", "Bảo hành hãng"),
            ("STORE", "Bảo hành cửa hàng"),
            ("EXTENDED", "Bảo hành mở rộng"),
            ("NONE", "Không bảo hành"),
        ),
    }
    for kind, choices in catalogs.items():
        for order, (code, name) in enumerate(choices):
            if option.objects.using(alias).filter(kind=kind, semantic_code=code).exists():
                continue
            if (
                option.objects.using(alias)
                .filter(kind=kind, name__iexact=name, deleted_at__isnull=True)
                .exists()
            ):
                continue
            option.objects.using(alias).create(
                owner_id=owner.pk,
                kind=kind,
                name=name,
                semantic_code=code,
                sort_order=order,
            )


class Migration(migrations.Migration):
    """Không xóa danh mục khi rollback vì có thể đã được sửa hoặc gắn thiết bị."""

    dependencies = [("workspace", "0019_alter_subscription_auto_renew")]
    operations = [migrations.RunPython(seed_asset_catalogs, migrations.RunPython.noop)]
