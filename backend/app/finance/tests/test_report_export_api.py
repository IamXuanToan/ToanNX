"""Xuất Excel/Word theo đúng bộ lọc và phạm vi cá nhân."""

from datetime import UTC, datetime
from io import BytesIO
from typing import Any
from unittest.mock import patch

import pytest
from docx import Document
from openpyxl import load_workbook

from app.finance.models.income import Income
from app.finance.permissions.income_permission import IncomePermission
from app.finance.permissions.report_permission import ReportPermission
from app.system.models.currency import Currency
from app.system.tests.helpers.permission_helper import grant

pytestmark = pytest.mark.django_db
URL = "/api/v1/finance/reports/export"


def _income(owner: Any, content: str, amount: int | None = 125000) -> Income:
    return Income.objects.create(
        owner=owner,
        currency=Currency.objects.get(code="VND"),
        source="MANUAL",
        received_at=datetime(2026, 11, 28, tzinfo=UTC),
        received_date="2026-11-28",
        amount=amount,
        original_amount=amount,
        amount_status="OK" if amount is not None else "UNKNOWN",
        tax_status="NOT_WITHHELD",
        content=content,
    )


def test_xlsx_personal_even_for_admin(superuser: Any, user: Any, login: Any) -> None:
    _income(superuser, '=HYPERLINK("https://example.org")')
    _income(superuser, "Không rõ tiền", None)
    _income(user, "Dữ liệu người khác", 900000)
    response = login(superuser).get(URL, {"year": 2026, "export_format": "xlsx", "owner": str(user.pk)})
    assert response.status_code == 200, response.content
    assert response["Cache-Control"] == "private, no-store"
    book = load_workbook(BytesIO(response.content), data_only=False)
    assert book.sheetnames == ["Tổng quan", "Theo tháng", "Giao dịch"]
    detail = book["Giao dịch"]
    assert detail.max_row == 4 and detail["D3"].data_type == "s"
    assert {detail["G3"].value, detail["G4"].value} == {125000, None}
    assert detail["A3"].number_format == "dd/mm/yyyy" and detail.freeze_panes == "A3"
    assert detail.page_setup.orientation == "landscape" and detail.print_title_rows == "$1:$2"
    assert book["Tổng quan"]["B7"].value == 125000


def test_docx_and_summary_share_filters(superuser: Any, user: Any, login: Any) -> None:
    _income(superuser, "Chọn", 500)
    _income(superuser, "Bỏ qua", 700)
    _income(user, "Chọn", 900)
    api = login(superuser)
    query = {"year": 2026, "scope": "PERSONAL", "search": "Chọn", "source": "MANUAL", "has_invoice": "false"}
    summary = api.get("/api/v1/finance/reports/summary", query)
    assert summary.status_code == 200, summary.content
    assert summary.json()["data"]["totals"]["total"] == "500"
    response = api.get(URL, {**query, "export_format": "docx"})
    assert response.status_code == 200, response.content
    document = Document(BytesIO(response.content))
    section = document.sections[0]
    assert section.page_width is not None and section.page_height is not None
    assert section.page_width > section.page_height
    assert len(document.tables[-1].rows) == 2
    assert document.tables[-1].rows[1].cells[3].text == "Chọn"
    assert "Bỏ qua" not in document._element.xml
    assert "tblHeader" in document._element.xml and "PAGE" in document.sections[0].footer._element.xml


def test_auth_validation_scope_and_limit(client: Any, user: Any, superuser: Any, login: Any) -> None:
    assert client.get(URL).status_code == 401
    api = login(user)
    assert api.get(URL).status_code == 403
    grant(user, ReportPermission.READ, IncomePermission.READ)
    assert api.get(URL, {"year": 2026, "export_format": "pdf"}).status_code == 400
    assert api.get(URL, {"year": 2026, "export_format": "xlsx", "platform": "bad"}).status_code == 400
    assert api.get(URL, {"year": 2026, "export_format": "xlsx", "scope": "ADMIN"}).status_code == 403
    api = login(superuser)
    assert api.get(URL, {"year": 2026, "export_format": "xlsx"}).status_code == 200
    _income(superuser, "Giới hạn")
    with patch("app.finance.services.report_export_service.EXPORT_LIMITS", {"xlsx": 0, "docx": 0}):
        assert api.get(URL, {"year": 2026, "export_format": "xlsx"}).status_code == 422
