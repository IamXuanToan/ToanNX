"""Repository truy vấn EmailTemplate."""

from typing import Any

from django.db.models import Q, QuerySet

from app.core.repositories.core_repository import CoreRepository
from app.system.models.email_template import EmailTemplate


class EmailTemplateRepository(CoreRepository[EmailTemplate]):
    """Truy vấn danh sách mẫu email theo phạm vi SYSTEM/PERSONAL và mã mẫu."""

    model = EmailTemplate

    def accessible_queryset(self, actor: Any) -> QuerySet[EmailTemplate]:
        """Lọc mẫu Portal theo nhóm cho phép và chủ sở hữu.

        Args:
            actor: Người đang xem Portal, kể cả Admin.

        Returns:
            Mẫu PERSONAL của actor và mẫu SYSTEM ACTIVE thuộc nhóm Portal.
        """
        return (
            self.get_queryset()
            .select_related("owner")
            .filter(
                category__in=[
                    EmailTemplate.Category.FEEDBACK_THANKS,
                    EmailTemplate.Category.CUSTOM,
                ],
            )
            .filter(
                Q(
                    scope=EmailTemplate.Scope.SYSTEM,
                    status=EmailTemplate.Status.ACTIVE,
                )
                | Q(scope=EmailTemplate.Scope.PERSONAL, owner=actor)
            )
        )

    def get_portal_by_id(self, actor: Any, pk: Any) -> EmailTemplate | None:
        """Tìm mẫu trong phạm vi Portal trước khi trả dữ liệu chi tiết.

        Args:
            actor: Người đang xem Portal.
            pk: Khóa chính của mẫu.

        Returns:
            Mẫu được phép hoặc None khi nằm ngoài phạm vi.
        """
        return self.accessible_queryset(actor).filter(pk=pk).first()

    def find_active_system_template(self, code: str, locale: str) -> EmailTemplate | None:
        """Tìm mẫu SYSTEM ACTIVE theo mã, ưu tiên locale yêu cầu.

        Args:
            code: Mã mẫu hệ thống.
            locale: Ngôn ngữ ưu tiên.

        Returns:
            Mẫu khớp locale hoặc mẫu đầu tiên cùng mã; None nếu không có.
        """
        qs = self.get_queryset().filter(
            code=code,
            scope=EmailTemplate.Scope.SYSTEM,
            status=EmailTemplate.Status.ACTIVE,
        )
        return qs.filter(locale=locale).first() or qs.first()

    def exists_code(
        self,
        *,
        code: str,
        locale: str = "vi",
        scope: str,
        owner: Any | None,
        exclude_pk: Any | None = None,
    ) -> bool:
        """Kiểm tra mã mẫu trùng trong phạm vi lưu trữ.

        Args:
            code: Mã mẫu cần kiểm tra.
            locale: Ngôn ngữ tương thích signature cũ; mã dùng chung cho mọi bản dịch.
            scope: Phạm vi SYSTEM hoặc PERSONAL.
            owner: Chủ sở hữu khi phạm vi PERSONAL.
            exclude_pk: Bản ghi bỏ qua khi cập nhật.

        Returns:
            True nếu đã có mẫu khác cùng mã trong phạm vi.
        """
        qs = self.get_queryset().filter(code=code, scope=scope)
        if scope == EmailTemplate.Scope.PERSONAL:
            qs = qs.filter(owner=owner)
        if exclude_pk is not None:
            qs = qs.exclude(pk=exclude_pk)
        return qs.exists()
