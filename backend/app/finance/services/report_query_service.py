"""Phạm vi và bộ lọc nhất quán giữa tổng hợp, biểu đồ và xuất tệp."""

from typing import Any

from django.db.models import QuerySet

from app.core.exceptions.authorization_error import AuthorizationError
from app.finance.constants.report_scope import ReportScope
from app.finance.models.income import Income
from app.finance.permissions.income_permission import IncomePermission
from app.finance.repositories.report_query_repository import ReportQueryRepository
from app.finance.services.income_service import IncomeService


class ReportQueryService:
    """PERSONAL khóa owner kể cả superuser; mặc định giữ hành vi API báo cáo cũ."""

    def __init__(self, income_service: IncomeService | None = None) -> None:
        """Khởi tạo ReportQueryService và các phụ thuộc dùng trong nghiệp vụ.

        Args:
            income_service: Service `IncomeService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `IncomeService` mặc định.
        """
        self.income_service = income_service or IncomeService()
        self.repository = ReportQueryRepository()

    def queryset(self, actor: Any, filters: dict[str, Any]) -> QuerySet[Income]:
        """ADMIN cần manage_all, không tin owner truyền từ trình duyệt.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            filters: Các điều kiện lọc bổ sung cho tập dữ liệu nguồn.

        Returns:
            QuerySet Income theo điều kiện đã chọn; chưa đánh giá cho đến khi caller đọc kết quả.

        Raises:
            AuthorizationError: Lỗi được phát sinh khi điều kiện kiểm tra trong thao tác không đạt.
        """
        params = dict(filters)
        scope = params.pop("scope", None)
        if scope == ReportScope.ADMIN and not actor.has_perm(IncomePermission.MANAGE_ALL.code):
            raise AuthorizationError()
        if scope == ReportScope.PERSONAL:
            params["owner"] = str(actor.pk)
        return self.repository.filtered(self.income_service.get_queryset_for(actor), params)
