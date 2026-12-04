"""Nghiệp vụ Thiết bị cá nhân: quy đổi tỷ giá, hạn bảo hành & hóa đơn riêng tư."""

from datetime import date, timedelta
from decimal import Decimal
from typing import Any

from django.db import transaction
from django.utils import timezone

from app.core.services.core_crud_service import CoreCrudService
from app.core.utils.model_decimal_fields import validate_model_decimal_fields
from app.system.models.attachment import Attachment
from app.system.services.attachment_service import AttachmentService
from app.workspace.constants.option_semantics import ASSET_OPTION_BINDINGS
from app.workspace.constants.workspace_defaults import AI_TOOL_ITEM_LIMIT
from app.workspace.models.asset import Asset
from app.workspace.permissions.asset_permission import AssetPermission
from app.workspace.repositories.asset_repository import AssetRepository
from app.workspace.services.workspace_alerts_cache_service import WorkspaceAlertsCacheService
from app.workspace.services.workspace_exchange_service import WorkspaceExchangeService
from app.workspace.services.workspace_option_reference_service import WorkspaceOptionReferenceService
from app.workspace.utils.date_math import add_months_clamped

_DECIMAL_ERROR_FIELDS = {"purchase_price_vnd": "purchase_price"}


class AssetService(CoreCrudService[Asset, AssetRepository]):
    """Quản lý thiết bị cá nhân của owner (mở toàn hệ thống với `workspace.asset.manage_all`)."""

    repository_class = AssetRepository
    owner_field = "owner"
    manage_all_permission = AssetPermission.MANAGE_ALL.code

    def __init__(
        self,
        repository: AssetRepository | None = None,
        exchange_service: WorkspaceExchangeService | None = None,
        attachment_service: AttachmentService | None = None,
        alerts_cache_service: WorkspaceAlertsCacheService | None = None,
    ) -> None:
        """Khởi tạo phụ thuộc quy đổi tỷ giá, file đính kèm và cache lịch.

        Args:
            repository: Repository của tài nguyên, mặc định tạo khi không truyền.
            exchange_service: Service quy đổi Decimal theo tiền tệ/ngày và tỷ giá nhập tay hoặc tham chiếu.
            attachment_service: Service xác minh quyền và bảo vệ chứng từ riêng tư.
            alerts_cache_service: Service cập nhật mốc cảnh báo sau commit.
        """
        super().__init__(repository or AssetRepository())
        self.option_reference_service = WorkspaceOptionReferenceService()
        self.exchange_service = exchange_service or WorkspaceExchangeService()
        self.attachment_service = attachment_service or AttachmentService()
        self.alerts_cache_service = alerts_cache_service or WorkspaceAlertsCacheService()

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> Asset:
        """Tạo thiết bị mới: kiểm tỷ giá ngoại tệ, tính hạn BH và gắn hóa đơn riêng tư.

        Args:
            actor: Người thao tác dùng để kiểm quyền, phạm vi và ghi nhận thay đổi.
            data: Dữ liệu đã qua serializer validate, chỉ chứa field được endpoint cho phép.

        Returns:
            Bản ghi đã tạo; dữ liệu suy ra được kiểm precision trước khi ghi.

        Raises:
            ValidationError: Số suy ra vượt precision hoặc dữ liệu nghiệp vụ không hợp lệ.
        """
        payload = dict(data)
        self.option_reference_service.apply(actor.pk, payload, None, ASSET_OPTION_BINDINGS)
        invoice_ids = payload.pop("invoice_attachment_ids", [])
        explicit_rate = payload.pop("exchange_rate", None)

        currency, rounded_price, rate, price_vnd = self.exchange_service.resolve_amount_vnd(
            payload.pop("currency_id"),
            payload["purchase_price"],
            payload["purchase_date"],
            explicit_rate=explicit_rate,
        )
        payload["currency"] = currency
        payload["purchase_price"] = rounded_price
        payload["exchange_rate"] = rate
        payload["purchase_price_vnd"] = price_vnd

        self._apply_warranty_dates(payload)
        validate_model_decimal_fields(Asset, payload, field_aliases=_DECIMAL_ERROR_FIELDS)

        asset = super().create(actor, payload)
        if invoice_ids:
            attachments = [
                self.attachment_service.set_visibility(actor, pk, Attachment.Visibility.PRIVATE)
                for pk in invoice_ids
            ]
            self.repository.set_invoice_attachments(asset, attachments)
        self.alerts_cache_service.schedule_alerts_next_due_on_commit()
        return asset

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> Asset:
        """Cập nhật thiết bị: tính lại tỷ giá nếu đổi tiền tệ/ngày/giá, cập nhật hóa đơn.

        Args:
            actor: Người thao tác dùng để kiểm quyền, phạm vi và ghi nhận thay đổi.
            pk: UUID tài nguyên cần thao tác, được kiểm quyền/phạm vi trước khi ghi.
            data: Dữ liệu đã qua serializer validate, chỉ chứa field được endpoint cho phép.

        Returns:
            Bản ghi sau cập nhật trong cùng giao dịch, lỗi không để lại dữ liệu dở dang.

        Raises:
            NotFoundError: Tài nguyên không tồn tại hoặc ngoài phạm vi thao tác.
            ValidationError: Số suy ra vượt precision hoặc dữ liệu nghiệp vụ không hợp lệ.
        """
        asset = self.get_for_write(actor, pk)
        payload = dict(data)
        self.option_reference_service.apply(asset.owner_id, payload, asset, ASSET_OPTION_BINDINGS)
        invoice_ids = payload.pop("invoice_attachment_ids", None)

        money_keys = {"currency_id", "purchase_price", "purchase_date", "exchange_rate"}
        if money_keys & set(payload):
            currency_id = payload.pop("currency_id", asset.currency_id)
            raw_price = payload.get("purchase_price", asset.purchase_price)
            purchase_date = payload.get("purchase_date", asset.purchase_date)
            if "exchange_rate" in payload:
                explicit_rate = payload.pop("exchange_rate")
            elif currency_id == asset.currency_id and purchase_date == asset.purchase_date:
                explicit_rate = asset.exchange_rate
            else:
                explicit_rate = None

            currency, rounded_price, rate, price_vnd = self.exchange_service.resolve_amount_vnd(
                currency_id,
                raw_price,
                purchase_date,
                explicit_rate=explicit_rate,
            )
            payload["currency"] = currency
            payload["purchase_price"] = rounded_price
            payload["exchange_rate"] = rate
            payload["purchase_price_vnd"] = price_vnd

        self._apply_warranty_dates(payload, existing=asset)
        validate_model_decimal_fields(Asset, payload, field_aliases=_DECIMAL_ERROR_FIELDS)
        updated = self.repository.update(asset, actor=actor, **payload)

        if invoice_ids is not None:
            attachments = [
                self.attachment_service.set_visibility(actor, att_id, Attachment.Visibility.PRIVATE)
                for att_id in invoice_ids
            ]
            self.repository.set_invoice_attachments(updated, attachments)

        self.alerts_cache_service.schedule_alerts_next_due_on_commit()
        return updated

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Xóa mềm thiết bị và cập nhật mốc cảnh báo.

        Args:
            actor: Người thao tác dùng để kiểm quyền, phạm vi và ghi nhận thay đổi.
            pk: UUID tài nguyên cần thao tác, được kiểm quyền/phạm vi trước khi ghi.
        """
        super().delete(actor, pk)
        self.alerts_cache_service.schedule_alerts_next_due_on_commit()

    def sync_warranty_status(self, actor: Any, asset: Asset, new_status: str) -> Asset:
        """Đồng bộ trạng thái từ phiếu bảo hành (không để service khác chạm ORM Asset).

        Args:
            actor: Người thao tác dùng để kiểm quyền, phạm vi và ghi nhận thay đổi.
            asset: Thiết bị đã tải và kiểm quyền tại service.
            new_status: Trạng thái do luồng bảo hành yêu cầu đồng bộ.

        Returns:
            Thiết bị hiện tại hoặc bản ghi sau khi đồng bộ trạng thái.
        """
        if asset.status == new_status:
            return asset
        return self.update(actor, asset.pk, {"status": new_status})

    def search_with_warranty_summary(
        self, actor: Any, query: str = "", status: str = ""
    ) -> tuple[list[Asset], int]:
        """Tra cứu thiết bị của chính `actor` cho AI Tool (luôn lọc `owner_id=actor.pk`).

        Args:
            actor: Người thao tác dùng để kiểm quyền, phạm vi và ghi nhận thay đổi.
            query: Cụm từ tìm trong thông tin nhận diện thiết bị, mặc định rỗng.
            status: Mã trạng thái cần lọc, mặc định rỗng để không giới hạn trạng thái.

        Returns:
            Danh sách giới hạn của chính actor và tổng số kết quả khớp.
        """
        return self.repository.search_for_owner(
            actor.pk,
            query=query,
            status=status,
            limit=AI_TOOL_ITEM_LIMIT,
        )

    def count_expiring_before(self, owner_id: Any, today: date, days_ahead: int = 30) -> int:
        """Đếm số thiết bị sắp hết bảo hành trong `days_ahead` ngày.

        Args:
            owner_id: ID chủ dữ liệu phải lọc; không mở rộng theo manage_all.
            today: Ngày bắt đầu tính cửa sổ cảnh báo.
            days_ahead: Số ngày nhìn trước từ ngày bắt đầu, mặc định 30 ngày.

        Returns:
            Số thiết bị còn hiệu lực có hạn bảo hành trong cửa sổ ngày.
        """
        return self.repository.count_expiring_before(owner_id, today, today + timedelta(days=days_ahead))

    def list_warranty_between(self, owner_id: Any, start_date: date, end_date: date) -> list[Asset]:
        """Thiết bị có hạn bảo hành rơi vào khoảng ngày (dùng cho Calendar).

        Args:
            owner_id: ID chủ dữ liệu phải lọc; không mở rộng theo manage_all.
            start_date: Ngày đầu khoảng, lấy cả ngày này.
            end_date: Ngày cuối khoảng, lấy cả ngày này.

        Returns:
            Danh sách thiết bị chưa bán/hỏng có hạn bảo hành trong khoảng.
        """
        return self.repository.list_with_warranty_between(owner_id, start_date, end_date)

    def sum_purchase_vnd(self, owner_id: Any, start_date: date, end_date: date) -> Decimal:
        """Tổng tiền mua thiết bị VNĐ trong khoảng ngày.

        Args:
            owner_id: ID chủ dữ liệu phải lọc; không mở rộng theo manage_all.
            start_date: Ngày đầu khoảng, lấy cả ngày này.
            end_date: Ngày cuối khoảng, lấy cả ngày này.

        Returns:
            Tổng VNĐ của thiết bị còn sống, bằng 0 nếu không có dữ liệu.
        """
        return self.repository.sum_purchase_vnd(owner_id, start_date, end_date)

    def _apply_warranty_dates(self, payload: dict[str, Any], *, existing: Asset | None = None) -> None:
        """Điền mặc định `warranty_start_date` = `purchase_date` và tự tính `warranty_end_date`.

        Args:
            payload: Dict đã validate, được bổ sung field suy ra ngay tại chỗ.
            existing: Bản ghi cũ khi sửa, bỏ trống khi tạo.
        """
        warranty_type = payload.get(
            "warranty_type", existing.warranty_type if existing else Asset.WarrantyType.MANUFACTURER
        )
        purchase_date = payload.get(
            "purchase_date", existing.purchase_date if existing else timezone.localdate()
        )
        if existing is None:
            start = payload.get("warranty_start_date") or purchase_date
            months = payload.get("warranty_months")
            if warranty_type != Asset.WarrantyType.NONE and payload.get("warranty_start_date") is None:
                payload["warranty_start_date"] = start
            if (
                warranty_type != Asset.WarrantyType.NONE
                and payload.get("warranty_end_date") is None
                and months
                and int(months) > 0
            ):
                payload["warranty_end_date"] = add_months_clamped(start, int(months), anchor_day=start.day)
            return

        warranty_changed = any(
            k in payload for k in ("warranty_type", "warranty_months", "warranty_start_date", "purchase_date")
        )
        if warranty_changed and "warranty_end_date" not in payload:
            start = payload.get("warranty_start_date", existing.warranty_start_date) or purchase_date
            months = payload.get("warranty_months", existing.warranty_months)
            if warranty_type != Asset.WarrantyType.NONE and months and int(months) > 0:
                payload["warranty_end_date"] = add_months_clamped(start, int(months), anchor_day=start.day)
