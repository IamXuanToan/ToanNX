"""Ánh xạ danh mục tùy chỉnh sang mã nền của nghiệp vụ hiện có."""

from app.workspace.models.asset import Asset
from app.workspace.models.subscription import Subscription
from app.workspace.models.vault_item import VaultItem
from app.workspace.models.workspace_option import WorkspaceOption

OPTION_SEMANTICS = {
    WorkspaceOption.Kind.SUBSCRIPTION_CATEGORY: Subscription.Category,
    WorkspaceOption.Kind.ASSET_CATEGORY: Asset.Category,
    WorkspaceOption.Kind.ASSET_STATUS: Asset.Status,
    WorkspaceOption.Kind.ASSET_PURCHASE_CHANNEL: Asset.PurchaseChannel,
    WorkspaceOption.Kind.ASSET_WARRANTY_TYPE: Asset.WarrantyType,
    WorkspaceOption.Kind.VAULT_CATEGORY: VaultItem.Category,
}

ASSET_OPTION_BINDINGS = {
    "brand": WorkspaceOption.Kind.ASSET_BRAND,
    "category": WorkspaceOption.Kind.ASSET_CATEGORY,
    "status": WorkspaceOption.Kind.ASSET_STATUS,
    "purchase_channel": WorkspaceOption.Kind.ASSET_PURCHASE_CHANNEL,
    "warranty_type": WorkspaceOption.Kind.ASSET_WARRANTY_TYPE,
}
SUBSCRIPTION_OPTION_BINDINGS = {
    "category": WorkspaceOption.Kind.SUBSCRIPTION_CATEGORY,
    "provider": None,
    "payment_method": WorkspaceOption.Kind.PAYMENT_METHOD,
}
VAULT_OPTION_BINDINGS = {"category": WorkspaceOption.Kind.VAULT_CATEGORY}
