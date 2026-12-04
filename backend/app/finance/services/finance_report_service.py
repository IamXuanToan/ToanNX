"""Báo cáo thu nhập theo năm/tháng (VNĐ): tổng thu nhập, đã khấu trừ (+ tiền thuế bị khấu trừ), chưa khấu trừ.

Không tính thuế phải nộp. Chỉ cộng giao dịch đã có số tiền (`amount_status = OK`); "chưa khấu trừ" gồm cả phần
chưa nhận diện (tách riêng một dòng). Kiểm luôn đúng: đã khấu trừ + chưa khấu trừ = tổng thu nhập.
"""

from datetime import date
from decimal import Decimal
from typing import Any

from django.db.models import Count, DecimalField, Q, QuerySet, Sum, Value
from django.db.models.functions import Coalesce, ExtractMonth

from app.finance.models.income import Income
from app.finance.services.income_service import IncomeService
from app.finance.services.report_query_service import ReportQueryService

ZERO = Value(Decimal(0), output_field=DecimalField(max_digits=18, decimal_places=4))
MONTHS = 12
WITHHELD = Q(tax_withheld=True)
NOT_WITHHELD = Q(tax_withheld=False)
UNCLASSIFIED = Q(tax_status=Income.TaxStatus.UNCLASSIFIED)
NEEDS_REVIEW = Q(amount_status=Income.AmountStatus.UNKNOWN) | Q(
    tax_status__in=(Income.TaxStatus.UNCLASSIFIED, Income.TaxStatus.NO_RATE)
)


def _totals() -> dict[str, Any]:
    """Các tổng dùng chung cho mọi nhóm.

    Returns:
        Dict kết quả gồm các khóa `count`, `total`, `withheld`, `tax`, `not_withheld`, `unclassified`.
    """
    return {
        "count": Count("id"),
        "total": Coalesce(Sum("amount"), ZERO),
        "withheld": Coalesce(Sum("amount", filter=WITHHELD), ZERO),
        "tax": Coalesce(Sum("tax_amount", filter=WITHHELD), ZERO),
        "not_withheld": Coalesce(Sum("amount", filter=NOT_WITHHELD), ZERO),
        "unclassified": Coalesce(Sum("amount", filter=UNCLASSIFIED), ZERO),
    }


class FinanceReportService:
    """Số liệu trong phạm vi xem thu nhập của người gọi (của mình, hoặc mọi người với `manage_all`)."""

    def __init__(self, income_service: IncomeService | None = None) -> None:
        """Khởi tạo phụ thuộc.

        Args:
            income_service: Service `IncomeService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `IncomeService` mặc định.
        """
        self.income_service = income_service or IncomeService()
        self.report_query_service = ReportQueryService(self.income_service)

    def summary(
        self,
        actor: Any,
        year: int,
        month: int | None,
        owner_ids: list[Any] | None = None,
        *,
        filters: dict[str, Any] | None = None,
        platform_filter: str = "",
    ) -> dict[str, Any]:
        """Thẻ tổng + theo nền tảng (dòng con theo %) + theo tháng + theo tiền tệ.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            year: Năm dương lịch cần tra cứu hoặc tổng hợp.
            month: Tháng dương lịch cần tra cứu; None biểu thị toàn năm khi được hỗ trợ.
            owner_ids: Danh sách khóa chính chủ sở hữu dùng để lọc trong phạm vi actor được phép. Mặc định
                None.
            filters: Các điều kiện lọc bổ sung cho tập dữ liệu nguồn. Mặc định None.
            platform_filter: Từ khóa tên nền tảng cần lọc trước mọi phép tổng hợp. Mặc định không lọc.

        Returns:
            Dict kết quả gồm các khóa `year`, `month`, `totals`, `by_platform`, `by_month`, `by_currency`.
        """
        scoped = self._period(actor, year, month, owner_ids, filters)
        if platform_filter:
            scoped = scoped.filter(platform__name__icontains=platform_filter)
        ok = scoped.filter(amount_status=Income.AmountStatus.OK)
        totals = ok.aggregate(**_totals())
        totals["needs_review"] = scoped.filter(NEEDS_REVIEW).count()
        by_platform = list(
            ok.values("platform_id", "platform__name", "platform__color", "tax_withheld", "tax_rate")
            .annotate(**_totals())
            .order_by("platform__name", "tax_rate")
        )
        by_currency = list(
            ok.values("currency__code", "currency__symbol", "currency__decimal_places")
            .annotate(
                count=Count("id"),
                original=Coalesce(Sum("original_amount"), ZERO),
                total=Coalesce(Sum("amount"), ZERO),
            )
            .order_by("currency__code")
        )
        return {
            "year": year,
            "month": month,
            "totals": totals,
            "by_platform": [self._platform_row(dict(row)) for row in by_platform],
            "by_month": self._months(ok) if month is None else [],
            "by_currency": [
                {
                    "currency": row["currency__code"],
                    "symbol": row["currency__symbol"],
                    "decimal_places": row["currency__decimal_places"],
                    "count": row["count"],
                    "original": row["original"],
                    "total": row["total"],
                }
                for row in by_currency
            ],
        }

    def range_summary(
        self,
        actor: Any,
        from_date: date,
        to_date: date,
        *,
        owner_ids: list[Any] | None = None,
        platform_filter: str = "",
        item_limit: int = 15,
    ) -> dict[str, Any]:
        """Tổng hợp dòng tiền theo khoảng ngày (VNĐ), kèm theo ngày, nền tảng và giao dịch gần nhất.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            from_date: Ngày bắt đầu khoảng thống kê.
            to_date: Ngày kết thúc khoảng thống kê.
            owner_ids: Danh sách khóa chính chủ sở hữu dùng để lọc trong phạm vi actor được phép. Mặc định
                None.
            platform_filter: Từ khóa giới hạn tên nền tảng trong báo cáo. Mặc định ''.
            item_limit: Số giao dịch gần nhất tối đa cần đưa vào báo cáo. Mặc định 15.

        Returns:
            Dict kết quả gồm các khóa `from_date`, `to_date`, `totals`, `by_platform`, `by_day`, `items`.
        """
        queryset = self.income_service.get_queryset_for(actor).filter(
            received_date__gte=from_date,
            received_date__lte=to_date,
        )
        if owner_ids:
            queryset = queryset.filter(owner_id__in=owner_ids)
        if platform_filter:
            queryset = queryset.filter(platform__name__icontains=platform_filter)
        ok = queryset.filter(amount_status=Income.AmountStatus.OK)
        totals = ok.aggregate(**_totals())
        by_platform = list(
            ok.values("platform_id", "platform__name", "platform__color", "tax_withheld", "tax_rate")
            .annotate(**_totals())
            .order_by("platform__name", "tax_rate")
        )
        by_day = list(
            ok.values("received_date")
            .annotate(count=Count("id"), total=Coalesce(Sum("amount"), ZERO))
            .order_by("-received_date")
        )
        items = list(
            ok.select_related("platform", "currency").order_by("-received_date", "-received_at")[:item_limit]
        )
        return {
            "from_date": from_date,
            "to_date": to_date,
            "totals": totals,
            "by_platform": [self._platform_row(dict(row)) for row in by_platform],
            "by_day": [
                {
                    "date": row["received_date"],
                    "count": int(row["count"] or 0),
                    "total": row["total"],
                }
                for row in by_day
            ],
            "items": [
                {
                    "id": str(item.pk),
                    "date": item.received_date,
                    "platform": item.platform.name if item.platform else "",
                    "content": item.content,
                    "amount": item.amount,
                    "currency": item.currency.code if item.currency else "VND",
                }
                for item in items
            ],
        }

    def monthly(
        self,
        actor: Any,
        year: int,
        owner_ids: list[Any] | None = None,
        *,
        filters: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """12 tháng năm chọn và năm trước + thu theo nền tảng từng tháng (dashboard).

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            year: Năm dương lịch cần tra cứu hoặc tổng hợp.
            owner_ids: Danh sách khóa chính chủ sở hữu dùng để lọc trong phạm vi actor được phép. Mặc định
                None.
            filters: Các điều kiện lọc bổ sung cho tập dữ liệu nguồn. Mặc định None.

        Returns:
            Dict kết quả gồm các khóa `year`, `months`, `previous_months`, `by_platform`.
        """
        current = self._period(actor, year, None, owner_ids, filters).filter(
            amount_status=Income.AmountStatus.OK
        )
        previous = self._period(actor, year - 1, None, owner_ids, filters).filter(
            amount_status=Income.AmountStatus.OK
        )
        platforms = (
            current.annotate(month=ExtractMonth("received_date"))
            .values("month", "platform__name", "platform__color")
            .annotate(total=Coalesce(Sum("amount"), ZERO))
            .order_by("month")
        )
        return {
            "year": year,
            "months": self._months(current),
            "previous_months": self._months(previous),
            "by_platform": [
                {
                    "month": row["month"],
                    "platform": row["platform__name"] or "",
                    "color": row["platform__color"] or "",
                    "total": row["total"],
                }
                for row in platforms
            ],
        }

    def _period(
        self,
        actor: Any,
        year: int,
        month: int | None,
        owner_ids: list[Any] | None = None,
        filters: dict[str, Any] | None = None,
    ) -> QuerySet[Income]:
        """Ghép bộ lọc năm, tháng và chủ sở hữu vào truy vấn báo cáo trong phạm vi actor.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            year: Năm dương lịch cần tra cứu hoặc tổng hợp.
            month: Tháng dương lịch cần tra cứu; None biểu thị toàn năm khi được hỗ trợ.
            owner_ids: Danh sách khóa chính chủ sở hữu dùng để lọc trong phạm vi actor được phép. Mặc định
                None.
            filters: Các điều kiện lọc bổ sung cho tập dữ liệu nguồn. Mặc định None.

        Returns:
            QuerySet Income đã giới hạn quyền actor, năm/tháng, chủ sở hữu và các điều kiện lọc báo cáo.
        """
        params = {**(filters or {}), "year": year, "month": month}
        if owner_ids:
            params["owner"] = owner_ids
        return self.report_query_service.queryset(actor, params)

    def _months(self, queryset: QuerySet[Income]) -> list[dict[str, Any]]:
        """Đủ 12 tháng (tháng không có giao dịch = 0).

        Args:
            queryset: QuerySet nguồn đã được caller chọn hoặc giới hạn phạm vi.

        Returns:
            Đủ 12 dòng từ tháng 1 đến 12, gồm count, total, withheld, tax, not_withheld và unclassified;
                tháng không có dữ liệu dùng số 0.
        """
        rows: dict[int, dict[str, Any]] = {
            int(row["month"]): dict(row)
            for row in queryset.annotate(month=ExtractMonth("received_date"))
            .values("month")
            .annotate(**_totals())
        }
        empty: dict[str, Any] = {
            "count": 0,
            "total": Decimal(0),
            "withheld": Decimal(0),
            "tax": Decimal(0),
            "not_withheld": Decimal(0),
            "unclassified": Decimal(0),
        }
        return [
            {"month": month, **{key: rows.get(month, empty)[key] for key in empty}}
            for month in range(1, MONTHS + 1)
        ]

    @staticmethod
    def _platform_row(row: dict[str, Any]) -> dict[str, Any]:
        """Chuyển dòng tổng hợp DB thành dữ liệu nền tảng cho báo cáo.

        Args:
            row: Một dòng dữ liệu nguồn để chuẩn hóa hoặc tổng hợp.

        Returns:
            Dict nền tảng gồm định danh, tên, màu và các số liệu tổng hợp thu nhập/khấu trừ.
        """
        return {
            "platform_id": row["platform_id"],
            "platform": row["platform__name"] or "",
            "color": row["platform__color"] or "",
            "tax_withheld": row["tax_withheld"],
            "tax_rate": row["tax_rate"],
            **{
                key: row[key] for key in ("count", "total", "withheld", "tax", "not_withheld", "unclassified")
            },
        }
