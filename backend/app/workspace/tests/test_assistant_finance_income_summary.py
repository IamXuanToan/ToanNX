"""Hồi quy tổng thu theo nền tảng: đúng tiền, thuế, kỳ và phạm vi cá nhân."""

from datetime import date, datetime, time
from decimal import Decimal
from typing import Any
from zoneinfo import ZoneInfo

import pytest

from app.core.constants.defaults import DEFAULT_TIMEZONE
from app.finance.models.income import Income
from app.finance.models.platform import Platform
from app.finance.permissions.income_permission import IncomePermission
from app.system.models.currency import Currency
from app.system.tests.helpers.permission_helper import grant
from app.workspace.permissions.assistant_permission import AssistantPermission
from app.workspace.services.assistant_tools_service import AssistantToolsService

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("use_superuser", [False, True])
@pytest.mark.parametrize("month", [11, None])
@pytest.mark.parametrize("platform_name", ["youtube", "khong-co-nen-tang"])
def test_platform_filter_applies_before_totals(
    user: Any, superuser: Any, vnd: Currency, use_superuser: bool, month: int | None, platform_name: str
) -> None:
    """Không để tổng nhiều nền tảng/người dùng lọt vào báo cáo đã chọn một nền tảng.

    Args:
        user: Tài khoản thành viên của fixture.
        superuser: Tài khoản quản trị dùng để kiểm khóa phạm vi cá nhân.
        vnd: Tiền tệ gốc có sẵn trong test.
        use_superuser: Có dùng quản trị làm người hỏi hay không.
        month: Tháng cụ thể hoặc None để kiểm cả năm.
        platform_name: Tên nền tảng cần lọc, gồm trường hợp không có kết quả.
    """
    actor = superuser if use_superuser else user
    other = user if use_superuser else superuser
    grant(actor, AssistantPermission.CHAT, IncomePermission.READ)
    youtube = Platform.objects.create(owner=actor, name="YouTube", code="YT-SUMMARY", default_currency=vnd)
    shopee = Platform.objects.create(owner=actor, name="Shopee", code="SP-SUMMARY", default_currency=vnd)
    for owner, platform, day, amount in (
        (actor, youtube, date(2026, 11, 5), 100000),
        (actor, youtube, date(2026, 10, 5), 200000),
        (actor, shopee, date(2026, 11, 5), 700000),
        (other, youtube, date(2026, 11, 5), 900000),
    ):
        Income.objects.create(
            owner=owner,
            platform=platform,
            currency=vnd,
            received_date=day,
            received_at=datetime.combine(day, time(8), tzinfo=ZoneInfo(DEFAULT_TIMEZONE)),
            original_amount=Decimal(amount),
            amount=Decimal(amount),
            tax_withheld=True,
            tax_amount=Decimal(amount) / 10,
        )
    args: dict[str, Any] = {"year": 2026, "platform_name": platform_name}
    if month is not None:
        args["month"] = month
    result = AssistantToolsService().execute_tool(actor, "get_finance_income_summary", args, is_owner=True)
    expected_total = (100000 if month else 300000) if platform_name == "youtube" else 0
    assert result["ok"] is True
    assert result["total_vnd"] == expected_total
    assert result["tax_vnd"] == expected_total // 10
    assert result["count"] == ((1 if month else 2) if expected_total else 0)
    assert {row["platform"] for row in result["platforms"]} == ({"YouTube"} if expected_total else set())
