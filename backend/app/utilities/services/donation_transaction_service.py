"""Service xử lý giao dịch quyên góp (DonationTransaction): ingest webhook, thống kê, kiểm duyệt, xuất CSV."""

import csv
import hmac
import io
import logging
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Any
from uuid import UUID

from django.core.exceptions import ObjectDoesNotExist
from django.db import DatabaseError, transaction
from django.db.models import Count, Q, QuerySet, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone

from app.core.exceptions.not_found_error import NotFoundError
from app.core.exceptions.validation_error import ValidationError
from app.core.services.core_crud_service import CoreCrudService
from app.core.utils.csv_safety import sanitize_csv_row
from app.finance.services.income_service import IncomeService
from app.finance.utils.vn_time import parse_sepay_datetime
from app.utilities.constants.donation_constants import (
    DEFAULT_TIER_EXPIRY_DAYS,
    DONATION_DEFAULT_LEADERBOARD_LIMIT,
    DONATION_MISSING_PAGE_CACHE_TTL_SECONDS,
)
from app.utilities.constants.public_cache import PUBLIC_CACHE_NAMESPACE, PUBLIC_CACHE_TTL_SECONDS
from app.utilities.models.donation_transaction import DonationTransaction
from app.utilities.models.page import Page
from app.utilities.permissions.donation_permission import DonationPermission
from app.utilities.repositories.donation_transaction_repository import DonationTransactionRepository
from app.utilities.repositories.page_repository import PageRepository
from app.utilities.services.donation_content_filter import DonationContentFilter
from app.utilities.services.donation_gift_classifier import DonationGiftClassifier
from app.utilities.utils.donation_memo import strip_donation_prefix

logger = logging.getLogger(__name__)


class DonationTransactionService(CoreCrudService[DonationTransaction, DonationTransactionRepository]):
    """Nghiệp vụ quyên góp: tự động bóc tách webhook, phân quyền 1 người vs tất cả."""

    repository_class = DonationTransactionRepository
    owner_field = "owner"
    manage_all_permission = DonationPermission.MANAGE_ALL.code
    public_cache_namespace = PUBLIC_CACHE_NAMESPACE

    def __init__(
        self,
        repository: DonationTransactionRepository | None = None,
        page_repository: PageRepository | None = None,
        income_service: IncomeService | None = None,
        content_filter: DonationContentFilter | None = None,
        gift_classifier: DonationGiftClassifier | None = None,
    ) -> None:
        """Khởi tạo phụ thuộc.

        Args:
            repository: Repository quản lý bản ghi; để trống dùng mặc định.
            page_repository: Repository đọc trang Donate.
            income_service: Service đồng bộ thu nhập Finance.
            content_filter: Bộ kiểm duyệt lời nhắn.
            gift_classifier: Bộ phân loại quà và bậc vinh danh.
        """
        super().__init__(repository or DonationTransactionRepository())
        self.page_repository = page_repository or PageRepository()
        self.income_service = income_service or IncomeService()
        self.content_filter = content_filter or DonationContentFilter()
        self.gift_classifier = gift_classifier or DonationGiftClassifier()

    def find_page_and_qr_by_token(self, webhook_token: str) -> tuple[Page, dict[str, Any]] | None:
        """Tìm trang Donate và mã QR có cấu hình khớp với webhook_token.

        Args:
            webhook_token: Token bí mật gắn với một phương thức nhận tiền.

        Returns:
            Cặp trang và mã QR khớp token, hoặc None.
        """
        if not webhook_token:
            return None

        # Quét các trang DONATION còn hoạt động
        candidate_pages = self.page_repository.list_active_donation_pages()

        for page in candidate_pages:
            config = page.content_config or {}
            qr_codes = config.get("qrCodes") or config.get("qr_codes") or []
            if isinstance(qr_codes, list):
                for item in qr_codes:
                    if not isinstance(item, dict):
                        continue
                    token = item.get("webhookToken") or item.get("webhook_token")
                    enabled = item.get("webhookEnabled") or item.get("webhook_enabled")
                    if enabled and token and hmac.compare_digest(str(token), str(webhook_token)):
                        return page, item

        return None

    @transaction.atomic
    def ingest_webhook(self, webhook_token: str, payload: dict[str, Any]) -> tuple[DonationTransaction, bool]:
        """Tiếp nhận webhook SePay theo webhook_token của mã QR.

        Raises:
            NotFoundError: Không tìm thấy trang hoặc mã QR có token này.
            ValidationError: Payload thiếu thông tin bắt buộc hoặc giao dịch không hợp lệ.

        Args:
            webhook_token: Token bí mật gắn với một phương thức nhận tiền.
            payload: Payload giao dịch SePay đầu vào.

        Returns:
            Cặp giao dịch và cờ tạo mới; giao dịch trùng trả cờ False.
        """
        match = self.find_page_and_qr_by_token(webhook_token)
        if match is None:
            raise NotFoundError("Không tìm thấy cấu hình mã QR tương ứng với webhook token này.")

        page, qr_item = match
        sepay_id = str(payload.get("id") or "").strip()
        if not sepay_id:
            raise ValidationError("Payload SePay thiếu trường id giao dịch.")

        raw_transfer_type = str(payload.get("transferType") or "").strip().lower()
        if raw_transfer_type and raw_transfer_type != "in":
            raise ValidationError("Chỉ tiếp nhận giao dịch tiền vào.")

        # Đọc và kiểm tra số tiền dương trước khi ghi nhận
        try:
            amount = int(Decimal(str(payload.get("transferAmount") or 0)))
        except (ValueError, TypeError, ArithmeticError) as exc:
            raise ValidationError("Số tiền giao dịch không hợp lệ.") from exc
        if amount <= 0:
            raise ValidationError("Số tiền giao dịch phải lớn hơn 0.")

        # Kiểm tra chống ghi nhận trùng lặp (và chặn dùng lại sepay_id chéo trang)
        existing = self.repository.find_by_sepay_id(sepay_id)
        if existing is not None:
            if existing.page_id != page.pk:
                raise ValidationError("Mã giao dịch SePay không hợp lệ.")
            return existing, False

        raw_content = str(payload.get("content") or payload.get("description") or "")
        received_at = parse_sepay_datetime(payload.get("transactionDate")) or timezone.now()

        # Kiểm duyệt từ ngữ
        is_censored = self.content_filter.is_censored(raw_content)

        # Bỏ tiền tố theo cấu hình của chủ trang, giữ tương thích với trang cũ.
        message = ""
        if not is_censored and raw_content:
            clean_msg = strip_donation_prefix(raw_content, page.content_config or {})
            message = clean_msg[:500]

        # Phân loại quà tặng & bậc vinh danh
        gift_type, gift_label = self.gift_classifier.classify_gift(amount, raw_content)
        tier = self.gift_classifier.classify_tier(amount)

        # Tính thời hạn vinh danh đếm ngược
        tier_expires_at = None
        if tier != DonationTransaction.Tier.NORMAL:
            config = page.content_config or {}
            expiry_days = int(config.get("leaderboardDays") or DEFAULT_TIER_EXPIRY_DAYS)
            tier_expires_at = timezone.now() + timedelta(days=expiry_days)

        # Danh xưng tri ân xoay vòng
        donor_title = self.gift_classifier.get_donor_title(sepay_id)

        # Lưu giao dịch
        donation = self.repository.create(
            actor=page.owner,
            page=page,
            qr_item_id=str(qr_item.get("id") or ""),
            owner=page.owner,
            sepay_id=sepay_id,
            amount=amount,
            donor_title=donor_title,
            message=message,
            original_content=raw_content,
            gift_type=gift_type,
            gift_label=gift_label,
            tier=tier,
            tier_expires_at=tier_expires_at,
            is_hidden=False,
            is_censored=is_censored,
            received_at=received_at,
        )

        self._sync_to_finance_income(donation, payload=payload)
        self.invalidate_public_cache()
        return donation, True

    def _sync_to_finance_income(
        self, donation: DonationTransaction, payload: dict[str, Any] | None = None
    ) -> None:
        """Đồng bộ giao dịch quyên góp SePay sang bản ghi Thu nhập (Income) của module Finance.

        Args:
            donation: Giao dịch Donate đã được lưu.
            payload: Payload giao dịch SePay đầu vào.
        """
        raw_payload = payload or {}
        try:
            with transaction.atomic():
                content = (
                    donation.original_content or donation.message or f"Ủng hộ trang {donation.page.title}"
                )
                self.income_service.record_donation_income(
                    owner=donation.owner,
                    sepay_id=donation.sepay_id,
                    received_at=donation.received_at,
                    content=content,
                    amount=Decimal(str(donation.amount)),
                    bank_name=str(raw_payload.get("gateway") or ""),
                    account_number=str(raw_payload.get("accountNumber") or ""),
                    reference_code=str(raw_payload.get("referenceCode") or ""),
                    sepay_payload=raw_payload,
                )
        except (DatabaseError, ObjectDoesNotExist, ValueError) as exc:
            logger.warning("Lỗi đồng bộ giao dịch quyên góp sang thu nhập tài chính: %s", exc)

    def list_public_feed(self, page_id: Any, limit: int = 20, page: int = 1) -> list[dict[str, Any]]:
        """Lấy danh sách các lượt ủng hộ công khai cho trang Donate (Redis TTL 600s).

        Args:
            page_id: ID trang nhận ủng hộ cần lọc.
            limit: Số bản ghi tối đa trả về.
            page: Số trang phân trang, bắt đầu từ 1.

        Returns:
            Các lượt ủng hộ đã kiểm phạm vi công khai và kiểm duyệt.
        """
        safe_page = max(1, int(page))
        safe_limit = max(1, int(limit))
        version = self.cache_service.namespace_version(PUBLIC_CACHE_NAMESPACE)
        cache_key = (
            None
            if version is None
            else f"{PUBLIC_CACHE_NAMESPACE}:{version}:donation_feed:{page_id}:p{safe_page}:l{safe_limit}"
        )
        cached = self.cache_service.get_json(cache_key) if cache_key else None
        if isinstance(cached, list):
            return cached

        page_obj = self.page_repository.find_published_by_id(page_id)
        if not page_obj:
            if cache_key:
                self.cache_service.set_json(cache_key, [], DONATION_MISSING_PAGE_CACHE_TTL_SECONDS)
            return []

        # Kiểm tra cờ ẩn số tiền của cấp trang hoặc của từng mã QR
        config = page_obj.content_config or {}
        is_page_hidden = bool(config.get("hideAmount") or config.get("hide_amount"))
        qr_codes = config.get("qrCodes") or config.get("qr_codes") or []
        hidden_amount_qr_ids = set()
        any_qr_hidden = False
        if isinstance(qr_codes, list):
            for q in qr_codes:
                if isinstance(q, dict) and (q.get("hideAmount") or q.get("hide_amount")):
                    any_qr_hidden = True
                    hidden_amount_qr_ids.add(str(q.get("id") or ""))

        offset = max(0, (safe_page - 1) * safe_limit)
        transactions = self.repository.list_public_feed_for_page(page_id, offset, safe_limit)

        results = []
        for tx in transactions:
            hide_amount = is_page_hidden or (tx.qr_item_id in hidden_amount_qr_ids) or any_qr_hidden
            results.append(
                {
                    "id": str(tx.id),
                    "donor_title": tx.donor_title,
                    "amount": None if hide_amount else tx.amount,
                    "hide_amount": hide_amount,
                    "gift_type": tx.gift_type,
                    "gift_label": tx.gift_label,
                    "tier": tx.tier,
                    "tier_expires_at": tx.tier_expires_at.isoformat() if tx.tier_expires_at else None,
                    "message": tx.message,
                    "received_at": tx.received_at.isoformat(),
                }
            )

        if cache_key:
            self.cache_service.set_json(cache_key, results, PUBLIC_CACHE_TTL_SECONDS)
        return results

    def list_public_leaderboard(self, page_id: Any) -> list[dict[str, Any]]:
        """Lấy danh sách Bảng Vinh danh (Đồng, Bạc, Vàng) còn hiệu lực đếm ngược (Redis TTL 600s).

        Args:
            page_id: ID trang nhận ủng hộ cần lọc.

        Returns:
            Các lượt vinh danh còn hiệu lực đã giới hạn dữ liệu công khai.
        """
        version = self.cache_service.namespace_version(PUBLIC_CACHE_NAMESPACE)
        cache_key = (
            None if version is None else f"{PUBLIC_CACHE_NAMESPACE}:{version}:donation_leaderboard:{page_id}"
        )
        cached = self.cache_service.get_json(cache_key) if cache_key else None
        if isinstance(cached, list):
            return cached

        page_obj = self.page_repository.find_published_by_id(page_id)
        if not page_obj:
            if cache_key:
                self.cache_service.set_json(cache_key, [], DONATION_MISSING_PAGE_CACHE_TTL_SECONDS)
            return []
        config = page_obj.content_config or {}
        is_page_hidden = bool(config.get("hideAmount") or config.get("hide_amount"))
        qr_codes = config.get("qrCodes") or config.get("qr_codes") or []
        hidden_amount_qr_ids = set()
        any_qr_hidden = False
        if isinstance(qr_codes, list):
            for q in qr_codes:
                if isinstance(q, dict) and (q.get("hideAmount") or q.get("hide_amount")):
                    any_qr_hidden = True
                    hidden_amount_qr_ids.add(str(q.get("id") or ""))

        now = timezone.now()
        transactions = self.repository.list_public_leaderboard_for_page(
            page_id, now, DONATION_DEFAULT_LEADERBOARD_LIMIT
        )

        results = []
        ttl = PUBLIC_CACHE_TTL_SECONDS
        for tx in transactions:
            if tx.tier_expires_at is not None:
                remaining = int((tx.tier_expires_at - now).total_seconds())
                if remaining > 0:
                    ttl = min(ttl, remaining)
            hide_amount = is_page_hidden or (tx.qr_item_id in hidden_amount_qr_ids) or any_qr_hidden
            results.append(
                {
                    "id": str(tx.id),
                    "donor_title": tx.donor_title,
                    "amount": None if hide_amount else tx.amount,
                    "hide_amount": hide_amount,
                    "gift_label": tx.gift_label,
                    "tier": tx.tier,
                    "tier_expires_at": tx.tier_expires_at.isoformat() if tx.tier_expires_at else None,
                    "message": tx.message,
                    "received_at": tx.received_at.isoformat(),
                }
            )

        if cache_key:
            self.cache_service.set_json(cache_key, results, max(1, ttl))
        return results

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> DonationTransaction:
        """Chỉ cho phép cập nhật cờ is_hidden/is_censored của giao dịch và xóa cache công khai sau commit.

        Args:
            actor: Người thực hiện, dùng để kiểm quyền và ghi nhật ký.
            pk: ID bản ghi cần thao tác.
            data: Các trường cập nhật đã qua serializer.

        Returns:
            Bản ghi sau cập nhật và vô hiệu cache công khai.

        Raises:
            ConflictError: Slug trùng hoặc phiên bản nội dung đã cũ.
        """
        donation = self.get_for_write(actor, pk)
        update_fields: dict[str, Any] = {}
        if "is_hidden" in data:
            update_fields["is_hidden"] = bool(data["is_hidden"])
        if "is_censored" in data:
            update_fields["is_censored"] = bool(data["is_censored"])
        if not update_fields:
            return donation
        updated = self.repository.update(donation, actor=actor, **update_fields)
        self.invalidate_public_cache()
        return updated

    def toggle_hidden(self, actor: Any, pk: Any, is_hidden: bool) -> DonationTransaction:
        """Chủ trang hoặc Admin có quyền MANAGE_ALL ẩn/hiện bình luận.

        Args:
            actor: Người thực hiện, dùng để kiểm quyền và ghi nhật ký.
            pk: ID bản ghi cần thao tác.
            is_hidden: Trạng thái ẩn lời nhắn cần áp dụng.

        Returns:
            Giao dịch sau khi đổi cờ ẩn lời nhắn.
        """
        return self.update(actor, pk, {"is_hidden": is_hidden})

    def summary_stats(
        self,
        actor: Any,
        date_from: Any = None,
        date_to: Any = None,
        page_id: Any = None,
        owner_id: Any = None,
    ) -> dict[str, Any]:
        """Thống kê doanh thu, số lượt donate theo phạm vi quyền (1 người vs tất cả).

        Args:
            actor: Người thực hiện, dùng để kiểm quyền và ghi nhật ký.
            date_from: Mốc bắt đầu lọc giao dịch, có thể bỏ trống.
            date_to: Mốc kết thúc lọc giao dịch, có thể bỏ trống.
            page_id: ID trang nhận ủng hộ cần lọc.
            owner_id: ID chủ sở hữu cần lọc trong phạm vi quyền.

        Returns:
            Tổng hợp số tiền, lượt ủng hộ, quà tặng và xu hướng theo ngày.
        """
        queryset = self.get_queryset_for(actor)
        if owner_id:
            queryset = queryset.filter(owner_id=self._parse_uuid(owner_id, "owner"))
        if date_from:
            queryset = queryset.filter(received_at__gte=self._parse_datetime_filter(date_from, "date_from"))
        if date_to:
            queryset = queryset.filter(received_at__lte=self._parse_datetime_filter(date_to, "date_to"))
        if page_id:
            queryset = queryset.filter(page_id=self._parse_uuid(page_id, "page_id"))

        aggregates = queryset.aggregate(
            total_amount=Sum("amount"),
            total_count=Count("id"),
            censored_count=Count("id", filter=Q(is_censored=True)),
            hidden_count=Count("id", filter=Q(is_hidden=True)),
        )

        # Cơ cấu quà tặng
        by_gift = list(
            queryset.values("gift_type", "gift_label")
            .annotate(count=Count("id"), total=Sum("amount"))
            .order_by("-count")[:10]
        )

        # Bảng vinh danh đang hoạt động
        now = timezone.now()
        active_tiers = queryset.filter(tier_expires_at__gt=now).values("tier").annotate(count=Count("id"))
        tier_counts = {item["tier"]: item["count"] for item in active_tiers}

        # Biến động ủng hộ theo ngày (TruncDate)
        daily_qs = (
            queryset.annotate(date=TruncDate("received_at"))
            .values("date")
            .annotate(amount=Sum("amount"), count=Count("id"))
            .order_by("date")
        )
        daily_trend = [
            {
                "date": item["date"].strftime("%Y-%m-%d") if item["date"] else "",
                "amount": item["amount"] or 0,
                "count": item["count"] or 0,
            }
            for item in daily_qs
        ]

        return {
            "total_amount": aggregates["total_amount"] or 0,
            "total_count": aggregates["total_count"] or 0,
            "censored_count": aggregates["censored_count"] or 0,
            "hidden_count": aggregates["hidden_count"] or 0,
            "by_gift": by_gift,
            "active_tier_counts": tier_counts,
            "daily_trend": daily_trend,
        }

    def export_csv(self, actor: Any, queryset: QuerySet[DonationTransaction] | None = None) -> str:
        """Xuất danh sách giao dịch ra định dạng CSV UTF-8 kèm BOM.

        Args:
            actor: Người thực hiện, dùng để kiểm quyền và ghi nhật ký.
            queryset: Queryset đã giới hạn quyền; None dùng phạm vi của actor.

        Returns:
            Nội dung CSV đã chống công thức và có BOM cho Excel.
        """
        scoped = queryset if queryset is not None else self.get_queryset_for(actor)
        scoped = scoped.order_by("-received_at")

        output = io.StringIO()
        # Ghi BOM UTF-8 để Excel mở không bị lỗi font tiếng Việt
        output.write("\ufeff")

        writer = csv.writer(output)
        writer.writerow(
            sanitize_csv_row(
                [
                    "Thời gian",
                    "Mã SePay",
                    "Trang nhận",
                    "Danh xưng",
                    "Số tiền (VNĐ)",
                    "Quà quy đổi",
                    "Bậc vinh danh",
                    "Lời nhắn",
                    "Nội dung gốc",
                    "Trạng thái",
                ]
            )
        )

        for tx in scoped:
            status_text = "Bình thường"
            if tx.is_censored:
                status_text = "Vi phạm từ ngữ (Đã che)"
            elif tx.is_hidden:
                status_text = "Chủ trang ẩn"

            writer.writerow(
                sanitize_csv_row(
                    [
                        tx.received_at.strftime("%Y-%m-%d %H:%M:%S"),
                        tx.sepay_id,
                        tx.page.title,
                        tx.donor_title,
                        tx.amount,
                        tx.gift_label,
                        tx.get_tier_display(),
                        tx.message,
                        tx.original_content,
                        status_text,
                    ]
                )
            )

        return output.getvalue()

    @staticmethod
    def _parse_uuid(value: Any, field: str) -> UUID:
        """Kiểm tra tham số UUID hợp lệ trước khi lọc queryset.

        Args:
            value: Giá trị đầu vào cần phân tích.
            field: Tên trường để gắn chi tiết lỗi.

        Returns:
            UUID hợp lệ để lọc dữ liệu.

        Raises:
            ValidationError: Giá trị không phải UUID.
        """
        try:
            return UUID(str(value).strip())
        except (ValueError, TypeError) as exc:
            raise ValidationError(details={field: ["Giá trị UUID không hợp lệ."]}) from exc

    @staticmethod
    def _parse_datetime_filter(value: Any, field: str) -> datetime | str:
        """Kiểm tra tham số ngày/giờ ISO trước khi lọc queryset.

        Args:
            value: Giá trị đầu vào cần phân tích.
            field: Tên trường để gắn chi tiết lỗi.

        Returns:
            Datetime đầu vào hoặc chuỗi ISO đã kiểm định.

        Raises:
            ValidationError: Giá trị không đúng định dạng ISO 8601.
        """
        if isinstance(value, datetime):
            return value
        raw = str(value).strip()
        try:
            datetime.fromisoformat(raw)
        except ValueError as exc:
            raise ValidationError(details={field: ["Định dạng ngày/giờ không hợp lệ (ISO 8601)."]}) from exc
        return raw

    def list_calendar_items(self, owner_id: Any, from_date: Any, to_date: Any) -> list[dict[str, Any]]:
        """Lấy danh sách giao dịch ủng hộ theo khoảng ngày cho Lịch tổng hợp.

        Args:
            owner_id: ID chủ sở hữu cần lọc trong phạm vi quyền.
            from_date: Ngày đầu khoảng lịch.
            to_date: Ngày cuối khoảng lịch.

        Returns:
            Các mục lịch từ giao dịch trong khoảng ngày.
        """
        rows = self.repository.filter(
            owner_id=owner_id,
            received_at__date__gte=from_date,
            received_at__date__lte=to_date,
        ).order_by("received_at")[:200]
        items: list[dict[str, Any]] = []
        for row in rows:
            local_dt = timezone.localtime(row.received_at)
            donor = (row.donor_title or "").strip() or "Ẩn danh"
            page_title = row.page.title if row.page else ""
            items.append(
                {
                    "id": f"don:{row.pk}:{local_dt.date().isoformat()}",
                    "source_id": str(row.pk),
                    "type": "donation",
                    "date": local_dt.date(),
                    "time": local_dt.strftime("%H:%M"),
                    "title": f"Donate từ {donor}",
                    "subtitle": row.message or page_title,
                    "status": row.tier or "DONATED",
                    "amount_vnd": Decimal(row.amount),
                    "is_completed": True,
                    "link": "/portal/donations",
                }
            )
        return items
