"""Nghiệp vụ tiền tệ: khóa tiền tệ gốc, không xóa tiền tệ đang được dùng."""

from typing import Any

from django.db import transaction

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.core.services.core_crud_service import CoreCrudService
from app.system.constants.currency_error_code import CurrencyErrorCode
from app.system.models.currency import Currency
from app.system.repositories.currency_repository import CurrencyRepository

_LOCKED_BASE_FIELDS = ("code", "is_active", "is_base", "decimal_places")


class CurrencyService(CoreCrudService[Currency, CurrencyRepository]):
    """Tài nguyên chung (không theo owner)."""

    repository_class = CurrencyRepository

    def __init__(self, repository: CurrencyRepository | None = None) -> None:
        """Khởi tạo repository tiền tệ.

        Args:
            repository: Repository được inject; mặc định tạo CurrencyRepository.
        """
        super().__init__(repository or CurrencyRepository())

    def find_by_code(self, code: str) -> Currency | None:
        """Tra tiền tệ chưa xóa theo mã, kể cả tiền tệ đang tắt.

        Args:
            code: Mã ISO được chuẩn hóa bằng bỏ khoảng trắng và chuyển chữ hoa.

        Returns:
            Tiền tệ phù hợp, hoặc None khi mã không tồn tại.
        """
        return self.repository.find_one(code=code.strip().upper())

    def get_active(self, pk: Any) -> Currency:
        """Lấy tiền tệ được phép chọn trong form.

        Args:
            pk: Khóa chính của tiền tệ cần chọn.

        Returns:
            Tiền tệ đang hoạt động.

        Raises:
            BusinessRuleError: Tiền tệ đang tắt, mã SYSTEM_CURRENCY_INACTIVE.
        """
        currency = self.repository.get_by_id(pk)
        if not currency.is_active:
            raise BusinessRuleError("Tiền tệ đang tắt.", code=CurrencyErrorCode.INACTIVE)
        return currency

    def base(self) -> Currency:
        """Lấy tiền tệ gốc đã cấu hình của hệ thống.

        Returns:
            Tiền tệ có is_base=True.

        Raises:
            BusinessRuleError: Hệ thống chưa có tiền tệ gốc.
        """
        currency = self.repository.find_one(is_base=True)
        if currency is None:
            raise BusinessRuleError("Chưa có tiền tệ gốc.", code=CurrencyErrorCode.BASE_LOCKED)
        return currency

    def get_active_by_code(self, code: str) -> Currency:
        """Lấy tiền tệ đang bật theo mã ISO, dùng tiền tệ gốc nếu mã trống.

        Args:
            code: Mã ISO, không phân biệt hoa/thường và khoảng trắng hai đầu.

        Returns:
            Tiền tệ phù hợp đang bật, hoặc tiền tệ gốc khi không truyền mã.

        Raises:
            BusinessRuleError: Mã không tồn tại/đang tắt, hoặc chưa có tiền tệ gốc.
        """
        cleaned = str(code or "").strip().upper()
        if not cleaned:
            return self.base()
        currency = self.repository.find_one(code=cleaned)
        if currency is None or not currency.is_active:
            raise BusinessRuleError(
                f"Tiền tệ '{cleaned}' không tồn tại hoặc đang tắt.",
                code=CurrencyErrorCode.INACTIVE,
            )
        return currency

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> Currency:
        """Cập nhật tiền tệ trong transaction, giữ khóa các field của tiền tệ gốc.

        Args:
            actor: Người thực hiện thay đổi.
            pk: Khóa tiền tệ cần sửa.
            data: Field đã validate; tiền tệ gốc chỉ đổi tên, ký hiệu và thứ tự.

        Returns:
            Tiền tệ sau cập nhật.

        Raises:
            BusinessRuleError: Sửa field bị khóa của tiền tệ gốc.
        """
        currency = self.get_for_write(actor, pk)
        if currency.is_base and any(
            field in data and data[field] != getattr(currency, field) for field in _LOCKED_BASE_FIELDS
        ):
            raise BusinessRuleError(
                "Không sửa mã/trạng thái của tiền tệ gốc.", code=CurrencyErrorCode.BASE_LOCKED
            )
        return super().update(actor, pk, data)

    @transaction.atomic
    def delete(self, actor: Any, pk: Any) -> None:
        """Xóa mềm tiền tệ chưa được dùng và không phải tiền tệ gốc.

        Args:
            actor: Người thực hiện xóa.
            pk: Khóa tiền tệ cần xóa.

        Raises:
            BusinessRuleError: Tiền tệ là tiền tệ gốc hoặc đang được tham chiếu.
        """
        currency = self.get_for_write(actor, pk)
        if currency.is_base:
            raise BusinessRuleError("Không xóa tiền tệ gốc.", code=CurrencyErrorCode.BASE_LOCKED)
        if self.repository.is_referenced(currency):
            raise BusinessRuleError(
                "Tiền tệ đang được dùng, hãy tắt thay vì xóa.", code=CurrencyErrorCode.IN_USE
            )
        self.repository.delete(currency, actor=actor)
