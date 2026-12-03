"""Bộ lọc cho tài nguyên Thiết bị cá nhân."""

import django_filters

from app.core.filters.core_reference_choice_in_filter import CoreReferenceChoiceInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.workspace.models.asset import Asset


class AssetFilter(django_filters.FilterSet):
    """Lọc nhiều giá trị theo loại, trạng thái, bảo hành, kênh mua và chủ sở hữu."""

    category = CoreReferenceChoiceInFilter(
        reference_field="category_ref_id",
        choices=Asset.Category.choices,
        help_text="Nhóm thiết bị (nhiều giá trị phân tách dấu phẩy).",
    )
    status = CoreReferenceChoiceInFilter(
        reference_field="status_ref_id",
        choices=Asset.Status.choices,
        help_text="Trạng thái thiết bị (nhiều giá trị phân tách dấu phẩy).",
    )
    warranty_type = CoreReferenceChoiceInFilter(
        reference_field="warranty_type_ref_id",
        choices=Asset.WarrantyType.choices,
        help_text="Loại bảo hành (nhiều giá trị phân tách dấu phẩy).",
    )
    purchase_channel = CoreReferenceChoiceInFilter(
        reference_field="purchase_channel_ref_id",
        choices=Asset.PurchaseChannel.choices,
        help_text="Kênh mua hàng (nhiều giá trị phân tách dấu phẩy).",
    )
    owner = CoreUUIDInFilter(
        field_name="owner_id",
        help_text="ID chủ sở hữu (chỉ áp dụng khi có quyền manage_all).",
    )

    brand_ref = CoreUUIDInFilter(field_name="brand_ref_id", help_text="Danh mục cá nhân, nhận nhiều UUID.")
    category_ref = CoreUUIDInFilter(
        field_name="category_ref_id", help_text="Danh mục cá nhân, nhận nhiều UUID."
    )
    status_ref = CoreUUIDInFilter(field_name="status_ref_id", help_text="Danh mục cá nhân, nhận nhiều UUID.")
    purchase_channel_ref = CoreUUIDInFilter(
        field_name="purchase_channel_ref_id", help_text="Danh mục cá nhân, nhận nhiều UUID."
    )
    warranty_type_ref = CoreUUIDInFilter(
        field_name="warranty_type_ref_id", help_text="Danh mục cá nhân, nhận nhiều UUID."
    )

    class Meta:
        """Khai báo model Asset và các trường được phép lọc."""

        model = Asset
        fields = ("category", "status", "warranty_type", "purchase_channel", "owner")
