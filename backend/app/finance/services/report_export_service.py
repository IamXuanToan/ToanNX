"""Xuất báo cáo từ một snapshot đã lọc và giới hạn quyền."""

from decimal import Decimal
from typing import Any

from django.utils import timezone

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.finance.constants.report_scope import ReportScope
from app.finance.models.income import Income
from app.finance.repositories.report_query_repository import ReportQueryRepository
from app.finance.services.report_docx_service import ReportDocxService
from app.finance.services.report_query_service import ReportQueryService
from app.finance.services.report_xlsx_service import ReportXlsxService

EXPORT_LIMITS = {"xlsx": 10000, "docx": 1000}
MAX_FILE_BYTES = 10 * 1024 * 1024


class ReportExportService:
    """Không tạo file công khai/R2, không xuất URL chứng từ hay bí mật."""

    def __init__(self) -> None:
        self.query_service = ReportQueryService()
        self.repository = ReportQueryRepository()
        self.xlsx_service = ReportXlsxService()
        self.docx_service = ReportDocxService()

    def export(self, actor: Any, params: dict[str, Any]) -> tuple[bytes, str, str]:
        """Chỉ một lần đọc chi tiết, tổng và bảng tháng lấy từ đúng các dòng đó.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            params: Tham số lọc hoặc tham số request theo tên.

        Returns:
            Tuple theo thứ tự (content, mime, f'finance-report-{params['year']}{suffix}.{kind}').

        Raises:
            BusinessRuleError: Tệp vượt 10 MB. Hãy thu hẹp bộ lọc.
        """
        params = dict(params)
        if params.get("scope") == ReportScope.PERSONAL:
            params["owner"] = str(actor.pk)
        kind = params["export_format"]
        limit = EXPORT_LIMITS[kind]
        rows = self.repository.export_rows(self.query_service.queryset(actor, params), limit)
        if len(rows) > limit:
            raise BusinessRuleError(
                f"Bản xuất {kind.upper()} tối đa {limit:,} giao dịch. Hãy thu hẹp bộ lọc."
            )
        totals = {key: Decimal(0) for key in ("total", "tax", "withheld", "not_withheld")}
        months: dict[int, dict[str, Any]] = {
            month: {"month": month, "count": 0, **totals} for month in range(1, 13)
        }
        details = []
        ok_count = 0
        for item in rows:
            known = item.amount_status == Income.AmountStatus.OK and item.amount is not None
            if known:
                ok_count += 1
                amount = item.amount or Decimal(0)
                tax = (item.tax_amount or Decimal(0)) if item.tax_withheld else Decimal(0)
                values = {
                    "total": amount,
                    "tax": tax,
                    "withheld": amount if item.tax_withheld else Decimal(0),
                    "not_withheld": Decimal(0) if item.tax_withheld else amount,
                }
                month = months[item.received_date.month]
                month["count"] += 1
                for key, value in values.items():
                    totals[key] += value
                    month[key] += value
            details.append(
                (
                    item.received_date,
                    item.owner.full_name
                    and f"{item.owner.full_name} ({item.owner.username})"
                    or item.owner.username,
                    item.platform.name if item.platform else "Chưa nhận diện",
                    item.content[:500],
                    item.currency.code,
                    item.original_amount if known else None,
                    item.amount if known else None,
                    item.tax_amount if known and item.tax_withheld else None,
                    item.get_tax_status_display(),
                    item.reference_code,
                )
            )
        title = f"BÁO CÁO THU NHẬP {params['year']}" + (
            f" / THÁNG {params['month']:02d}" if params.get("month") else ""
        )
        snapshot = {
            "title": title,
            "generated": timezone.localtime().strftime("%d/%m/%Y %H:%M:%S"),
            "filters": "; ".join(
                f"{key}: {','.join(map(str, value)) if isinstance(value, list) else value}"
                for key, value in params.items()
                if value not in (None, "", []) and key != "export_format"
            ),
            "totals": totals,
            "months": list(months.values()),
            "details": details,
            "count": len(rows),
            "known_count": ok_count,
        }
        content, mime = (
            self.xlsx_service.render(snapshot) if kind == "xlsx" else self.docx_service.render(snapshot)
        )
        if len(content) > MAX_FILE_BYTES:
            raise BusinessRuleError("Tệp vượt 10 MB. Hãy thu hẹp bộ lọc.")
        suffix = f"-{params['month']:02d}" if params.get("month") else ""
        return content, mime, f"finance-report-{params['year']}{suffix}.{kind}"
