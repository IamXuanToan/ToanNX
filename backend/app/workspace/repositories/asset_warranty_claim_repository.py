"""Repository Phiếu Bảo hành & Sửa chữa thiết bị."""

from collections.abc import Iterable
from datetime import date
from decimal import Decimal
from typing import Any

from django.db.models import Q, QuerySet, Sum, Value
from django.db.models.functions import Coalesce

from app.core.repositories.core_repository import CoreRepository
from app.system.models.attachment import Attachment
from app.workspace.models.asset_warranty_claim import AssetWarrantyClaim

OPEN_STATUSES = (
    AssetWarrantyClaim.Status.SUBMITTED,
    AssetWarrantyClaim.Status.INSPECTING,
    AssetWarrantyClaim.Status.WAITING_PARTS,
)


class AssetWarrantyClaimRepository(CoreRepository[AssetWarrantyClaim]):
    """Truy xuất phiếu bảo hành kèm thiết bị, tiền tệ và tệp chứng từ."""

    model = AssetWarrantyClaim

    def set_attachments(self, claim: AssetWarrantyClaim, attachments: Iterable[Attachment]) -> None:
        """Thay quan hệ chứng từ tại repository, không để service gọi ORM trực tiếp.

        Args:
            claim: Phiếu đã qua kiểm quyền tại service.
            attachments: File đã được service xác minh/chuyển riêng tư; rỗng để gỡ hết.
        """
        claim.attachments.set(attachments)

    def find_latest_open_for_asset(self, asset_id: Any) -> AssetWarrantyClaim | None:
        """Tải phiếu mở mới nhất để đồng bộ trạng thái mà không prefetch file không dùng.

        Args:
            asset_id: ID thiết bị đã xác minh tại service.

        Returns:
            Phiếu đang mở mới nhất theo ngày gửi/thời điểm tạo, hoặc None nếu không còn.
        """
        return (
            super()
            .get_queryset()
            .filter(asset_id=asset_id, status__in=OPEN_STATUSES)
            .order_by("-submitted_date", "-created_at")
            .first()
        )

    def get_queryset(self) -> QuerySet[AssetWarrantyClaim]:
        """Nạp trước quan hệ để không phát sinh N+1.

        Returns:
            QuerySet bản ghi còn sống, kèm quan hệ/annotation được method khai.
        """
        return (
            super()
            .get_queryset()
            .select_related("owner", "asset", "currency")
            .prefetch_related("attachments")
        )

    def has_open_claim_for_asset(self, asset_id: Any, *, exclude_pk: Any | None = None) -> bool:
        """Kiểm tra thiết bị còn phiếu nào đang mở hay không.

        Args:
            asset_id: UUID thiết bị cha cần lọc.
            exclude_pk: UUID phiếu cần bỏ qua khi kiểm còn phiếu mở.

        Returns:
            True khi thiết bị còn ít nhất một phiếu đang mở sau khi bỏ exclude_pk.
        """
        qs = super().get_queryset().filter(asset_id=asset_id, status__in=OPEN_STATUSES)
        if exclude_pk is not None:
            qs = qs.exclude(pk=exclude_pk)
        return qs.exists()

    def count_with_code_prefix(self, owner_id: Any, prefix: str) -> int:
        """Đếm số phiếu mang tiền tố `BH-YYYYMM-` (cả bản xóa mềm để giữ số tăng đều).

        Args:
            owner_id: ID chủ dữ liệu phải lọc; không mở rộng theo manage_all.
            prefix: Tiền tố mã phiếu đã dựng theo tháng cần cấp mã.

        Returns:
            Số phiếu cùng owner mang tiền tố, tính cả bản đã xóa mềm để giữ bộ đếm.
        """
        return (
            self.get_queryset_with_deleted().filter(owner_id=owner_id, claim_code__startswith=prefix).count()
        )

    def sum_cost_vnd(self, owner_id: Any, start_date: date, end_date: date) -> Decimal:
        """Tổng chi phí sửa chữa/bảo hành VNĐ phát sinh trong khoảng ngày.

        Args:
            owner_id: ID chủ dữ liệu phải lọc; không mở rộng theo manage_all.
            start_date: Ngày đầu khoảng, lấy cả ngày này.
            end_date: Ngày cuối khoảng, lấy cả ngày này.

        Returns:
            Tổng chi phí VNĐ của owner trong khoảng, bằng 0 nếu không có dữ liệu.
        """
        agg = (
            super()
            .get_queryset()
            .filter(owner_id=owner_id, submitted_date__gte=start_date, submitted_date__lte=end_date)
            .aggregate(total=Coalesce(Sum("cost_vnd"), Value(Decimal("0"))))
        )
        return Decimal(agg["total"])

    def list_calendar_events(
        self, owner_id: Any, start_date: date, end_date: date
    ) -> list[AssetWarrantyClaim]:
        """Phiếu bảo hành có mốc hẹn trả hoặc hạn BH linh kiện rơi vào khoảng lịch.

        Args:
            owner_id: ID chủ dữ liệu phải lọc; không mở rộng theo manage_all.
            start_date: Ngày đầu khoảng, lấy cả ngày này.
            end_date: Ngày cuối khoảng, lấy cả ngày này.

        Returns:
            Phiếu của owner có hẹn trả hoặc hạn linh kiện trong khoảng, theo ngày gửi.
        """
        return list(
            self.get_queryset()
            .filter(owner_id=owner_id)
            .filter(
                Q(estimated_return_date__gte=start_date, estimated_return_date__lte=end_date)
                | Q(part_warranty_end_date__gte=start_date, part_warranty_end_date__lte=end_date)
            )
            .order_by("estimated_return_date", "part_warranty_end_date")
        )
