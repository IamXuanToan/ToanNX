"""Bộ lọc cho Két sắt Bí mật cá nhân."""

import django_filters

from app.core.filters.core_reference_choice_in_filter import CoreReferenceChoiceInFilter
from app.core.filters.core_uuid_in_filter import CoreUUIDInFilter
from app.workspace.models.vault_item import VaultItem


class VaultItemFilter(django_filters.FilterSet):
    """Lọc theo phân loại bí mật và chủ sở hữu."""

    category = CoreReferenceChoiceInFilter(
        reference_field="category_ref_id",
        choices=VaultItem.Category.choices,
        help_text="Phân loại bí mật (SERVER, API_KEY, ACCOUNT...).",
    )
    owner = CoreUUIDInFilter(
        field_name="owner_id",
        help_text="ID chủ sở hữu (chỉ áp dụng khi có quyền manage_all).",
    )

    category_ref = CoreUUIDInFilter(
        field_name="category_ref_id", help_text="Danh mục cá nhân, nhận nhiều UUID."
    )

    class Meta:
        """Khai báo model VaultItem và các trường được phép lọc."""

        model = VaultItem
        fields = ("category", "owner")
