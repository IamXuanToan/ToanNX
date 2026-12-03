"""Hóa đơn / chứng từ: file private bắt buộc, gắn giao dịch của mình, quy VNĐ, đối chiếu."""

from decimal import Decimal
from typing import Any

from django.db import transaction

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.core.exceptions.validation_error import ValidationError
from app.core.services.core_crud_service import CoreCrudService
from app.core.utils.model_decimal_fields import validate_model_decimal_fields
from app.finance.constants.finance_choices import RateSource
from app.finance.constants.finance_error_code import FinanceErrorCode
from app.finance.models.invoice import Invoice
from app.finance.permissions.invoice_permission import InvoicePermission
from app.finance.repositories.income_repository import IncomeRepository
from app.finance.repositories.invoice_repository import InvoiceRepository
from app.finance.services.currency_converter import CurrencyConverter
from app.finance.services.invoice_type_service import InvoiceTypeService
from app.finance.services.platform_service import PlatformService
from app.system.constants.currency_error_code import CurrencyErrorCode
from app.system.models.attachment import Attachment
from app.system.services.attachment_service import AttachmentService
from app.system.services.currency_service import CurrencyService
from app.system.services.exchange_rate_service import ExchangeRateService

AMOUNT_FIELDS = (
    "currency_id",
    "original_amount",
    "original_tax_amount",
    "rate_source",
    "exchange_rate",
    "issued_on",
)


class InvoiceService(CoreCrudService[Invoice, InvoiceRepository]):
    """Không ảnh hưởng số báo cáo."""

    repository_class = InvoiceRepository
    owner_field = "owner"
    manage_all_permission = InvoicePermission.MANAGE_ALL.code

    def __init__(
        self,
        repository: InvoiceRepository | None = None,
        income_repository: IncomeRepository | None = None,
        platform_service: PlatformService | None = None,
        currency_service: CurrencyService | None = None,
        exchange_rate_service: ExchangeRateService | None = None,
        attachment_service: AttachmentService | None = None,
    ) -> None:
        """Khởi tạo các phụ thuộc xử lý hóa đơn và liên kết.

        Args:
            repository: Kho hóa đơn; mặc định dùng InvoiceRepository.
            income_repository: Kho giao dịch để kiểm chủ sở hữu khi gắn chứng từ.
            platform_service: Dịch vụ kiểm nền tảng được phép dùng.
            currency_service: Dịch vụ lấy tiền tệ đang hoạt động.
            exchange_rate_service: Dịch vụ giải tỷ giá theo ngày lập.
            attachment_service: Dịch vụ kiểm quyền và chuyển chứng từ sang riêng tư.
        """
        super().__init__(repository or InvoiceRepository())
        self.income_repository = income_repository or IncomeRepository()
        self.platform_service = platform_service or PlatformService()
        self.currency_service = currency_service or CurrencyService()
        self.exchange_rate_service = exchange_rate_service or ExchangeRateService()
        self.attachment_service = attachment_service or AttachmentService()
        self.converter = CurrencyConverter()
        self.invoice_type_service = InvoiceTypeService()

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> Invoice:
        """Tạo hóa đơn cùng liên kết tệp/giao dịch trong một transaction.

        Args:
            actor: Người tạo và sở hữu hóa đơn.
            data: Dữ liệu đã qua serializer, gồm UUID các liên kết.

        Returns:
            Hóa đơn đã lưu với các liên kết được đồng bộ.

        Raises:
            ValidationError: Danh mục hoặc số Decimal tính ra không hợp lệ.
            BusinessRuleError: Kỳ, số chứng từ, tiền, file hoặc giao dịch vi phạm nghiệp vụ.
        """
        data = dict(data)
        self._apply_doc_type_reference(actor, data)
        attachment_ids = data.pop("attachment_ids", [])
        income_ids = data.pop("income_ids", [])
        self._validate(actor, data, None)
        fields = {**data, **self._amounts(data)}
        invoice = super().create(actor, fields)
        self._sync_relations(actor, invoice, attachment_ids, income_ids)
        return invoice

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> Invoice:
        """Sửa hóa đơn trong phạm vi quyền, chỉ đồng bộ liên kết được gửi kèm.

        Args:
            actor: Người sửa, phải có quyền trên hóa đơn.
            pk: UUID hóa đơn cần cập nhật.
            data: Các field thay đổi; bỏ UUID liên kết thì giữ liên kết hiện tại.

        Returns:
            Hóa đơn sau cập nhật và đồng bộ liên kết.

        Raises:
            ValidationError: Danh mục hoặc snapshot Decimal không hợp lệ.
            BusinessRuleError: Dữ liệu vi phạm nghiệp vụ; transaction không lưu dở dang.
        """
        invoice = self.get_for_write(actor, pk)
        data = dict(data)
        self._apply_doc_type_reference(invoice.owner, data, invoice)
        attachment_ids = data.pop("attachment_ids", None)
        income_ids = data.pop("income_ids", None)
        merged = {
            "doc_type": invoice.doc_type,
            "issuer": invoice.issuer,
            "number": invoice.number,
            "period_from": invoice.period_from,
            "period_to": invoice.period_to,
            "currency_id": invoice.currency_id,
            "original_amount": invoice.original_amount,
            "original_tax_amount": invoice.original_tax_amount,
            "rate_source": invoice.rate_source,
            "exchange_rate": invoice.exchange_rate,
            "issued_on": invoice.issued_on,
            **data,
        }
        self._validate(invoice.owner, merged, invoice.pk)
        fields = dict(data)
        if any(key in data for key in AMOUNT_FIELDS):
            fields.update(self._amounts(merged))
        invoice = self.repository.update(invoice, actor=actor, **fields)
        self._sync_relations(actor, invoice, attachment_ids, income_ids)
        return invoice

    def _apply_doc_type_reference(
        self, owner: Any, payload: dict[str, Any], current: Invoice | None = None
    ) -> None:
        """Đồng bộ danh mục loại hóa đơn dùng chung và mã ngữ nghĩa của chứng từ.

        Args:
            owner: Chủ hóa đơn dùng làm ngữ cảnh tra danh mục qua service.
            payload: Dict được sửa tại chỗ từ UUID sang đối tượng tham chiếu/mã nền.
            current: Hóa đơn hiện tại, cho phép giữ loại đã tắt đang được tham chiếu.

        Raises:
            ValidationError: Thiếu loại, chọn mới loại đã tắt hoặc mã nền không khớp.
        """
        if "doc_type_ref_id" not in payload:
            if current and "doc_type" in payload and payload["doc_type"] != current.doc_type:
                payload["doc_type_ref"] = None
            if current is None and "doc_type" not in payload:
                raise ValidationError(details={"doc_type": ["Chọn loại hóa đơn."]})
            return
        pk = payload.pop("doc_type_ref_id")
        if pk is None:
            payload["doc_type_ref"] = None
            if current is None:
                payload.setdefault("doc_type", Invoice.DocType.OTHER)
            return
        reference = self.invoice_type_service.get_for_write(owner, pk)
        if not reference.is_active and (current is None or current.doc_type_ref_id != reference.pk):
            raise ValidationError(details={"doc_type_ref_id": ["Loại hóa đơn đã tắt sử dụng."]})
        if "doc_type" in payload and payload["doc_type"] != reference.semantic_code:
            raise ValidationError(details={"doc_type": ["Loại nền không khớp danh mục được chọn."]})
        payload["doc_type_ref"] = reference
        payload["doc_type"] = reference.semantic_code

    def reconciliation(self, invoice: Invoice) -> dict[str, Decimal]:
        """Tính số đối chiếu giao dịch chưa xóa, không thay đổi số liệu báo cáo.

        Args:
            invoice: Hóa đơn đã tải cùng giao dịch prefetch khi có.

        Returns:
            Số giao dịch, tổng tiền/thuế/gross và chênh lệch với chứng từ dạng Decimal.
        """
        incomes = self.repository.list_incomes(invoice)
        amount = sum((item.amount or Decimal(0) for item in incomes), Decimal(0))
        tax = sum((item.tax_amount or Decimal(0) for item in incomes if item.tax_withheld), Decimal(0))
        gross = sum((item.gross_amount or Decimal(0) for item in incomes), Decimal(0))
        return {
            "income_count": Decimal(len(incomes)),
            "income_amount": amount,
            "income_tax_amount": tax,
            "income_gross_amount": gross,
            "gross_difference": invoice.amount - gross,
            "tax_difference": (invoice.tax_amount or Decimal(0)) - tax,
        }

    def _validate(self, actor: Any, data: dict[str, Any], exclude_id: Any) -> None:
        """Kiểm kỳ, trùng số, nền tảng và quan hệ thuế/tổng tiền trước ghi dữ liệu.

        Args:
            actor: Chủ hóa đơn, dùng xác định phạm vi trùng số và nền tảng.
            data: Snapshot đầy đủ của các field nghiệp vụ.
            exclude_id: UUID bỏ qua khi kiểm trùng trong thao tác sửa; None khi tạo.

        Raises:
            BusinessRuleError: Kỳ đảo, số trùng hoặc tiền thuế lớn hơn tổng tiền.
        """
        if data.get("period_from") and data.get("period_to") and data["period_from"] > data["period_to"]:
            raise BusinessRuleError("Kỳ không hợp lệ.", code=FinanceErrorCode.INVOICE_PERIOD_INVALID)
        if data.get("number") and self.repository.exists_number(
            actor.pk, data["doc_type"], data["issuer"], data["number"], exclude_id
        ):
            raise BusinessRuleError("Đã có chứng từ cùng số.", code=FinanceErrorCode.INVOICE_DUPLICATE)
        if data.get("platform_id"):
            self.platform_service.get_usable(actor, data["platform_id"])
        tax = data.get("original_tax_amount")
        if tax is not None and Decimal(tax) > Decimal(data["original_amount"]):
            raise BusinessRuleError(
                "Tiền thuế lớn hơn tổng tiền.", code=FinanceErrorCode.INVOICE_PERIOD_INVALID
            )

    def _amounts(self, data: dict[str, Any]) -> dict[str, Any]:
        """Quy VNĐ theo ngày lập và kiểm toàn bộ Decimal trước khi chạm DB.

        Args:
            data: Snapshot tiền gốc, thuế, tiền tệ, ngày lập và tùy chọn tỷ giá.

        Returns:
            Các field Decimal đã làm tròn cùng nguồn/ngày tỷ giá.

        Raises:
            BusinessRuleError: Thiếu tỷ giá nhập tay hoặc không giải được tỷ giá API.
            ValidationError: Tiền/tỷ giá sau tính vượt precision cột model.
        """
        currency = self.currency_service.get_active(data["currency_id"])
        original = self.converter.round_original(Decimal(data["original_amount"]), currency.decimal_places)
        tax_raw = data.get("original_tax_amount")
        original_tax = (
            self.converter.round_original(Decimal(tax_raw), currency.decimal_places)
            if tax_raw is not None
            else None
        )
        if currency.is_base:
            rate, source, rate_date = Decimal(1), RateSource.BASE, None
        elif data.get("rate_source") == RateSource.MANUAL:
            if not data.get("exchange_rate"):
                raise BusinessRuleError("Nhập tỷ giá.", code=FinanceErrorCode.EXCHANGE_RATE_UNAVAILABLE)
            rate, source, rate_date = Decimal(data["exchange_rate"]), RateSource.MANUAL, data["issued_on"]
        else:
            try:
                fetched = self.exchange_rate_service.resolve(currency, data["issued_on"])
            except BusinessRuleError as exc:
                if exc.code == CurrencyErrorCode.RATE_UNAVAILABLE:
                    raise BusinessRuleError(
                        str(exc.message), code=FinanceErrorCode.EXCHANGE_RATE_UNAVAILABLE
                    ) from exc
                raise
            rate, source, rate_date = fetched.rate, RateSource.API, fetched.rate_date
        fields = {
            "original_amount": original,
            "original_tax_amount": original_tax,
            "exchange_rate": rate,
            "rate_source": source,
            "rate_date": rate_date,
            "amount": self.converter.to_vnd(original, rate),
            "tax_amount": self.converter.to_vnd(original_tax, rate) if original_tax is not None else None,
        }
        return validate_model_decimal_fields(
            Invoice,
            fields,
            field_aliases={"amount": "original_amount", "tax_amount": "original_tax_amount"},
        )

    def _sync_relations(
        self, actor: Any, invoice: Invoice, attachment_ids: list[Any] | None, income_ids: list[Any] | None
    ) -> None:
        """Đồng bộ liên kết, giữ chứng từ riêng tư và chỉ nhận giao dịch của chủ hóa đơn.

        Args:
            actor: Người thao tác, dùng kiểm quyền trên từng tệp.
            invoice: Hóa đơn đích đã được kiểm quyền ghi.
            attachment_ids: UUID tệp mới; None để giữ nguyên, danh sách rỗng bị từ chối.
            income_ids: UUID giao dịch mới; None để giữ nguyên, rỗng để gỡ hết.

        Raises:
            BusinessRuleError: Thiếu tệp hoặc có giao dịch không tồn tại/khác chủ.
        """
        if attachment_ids is not None:
            if not attachment_ids:
                raise BusinessRuleError(
                    "Cần ít nhất một file.", code=FinanceErrorCode.INVOICE_ATTACHMENT_REQUIRED
                )
            # Chứng từ luôn ở kho riêng tư: file đang công khai được chuyển sang (kiểm luôn quyền với file).
            attachments = [
                self.attachment_service.set_visibility(actor, pk, Attachment.Visibility.PRIVATE)
                for pk in attachment_ids
            ]
            self.repository.set_attachments(invoice, attachments)
        if income_ids is not None:
            incomes = list(self.income_repository.filter(pk__in=income_ids, owner_id=invoice.owner_id))
            if len(incomes) != len(set(income_ids)):
                raise BusinessRuleError(
                    "Giao dịch không hợp lệ.", code=FinanceErrorCode.INVOICE_INCOME_INVALID
                )
            self.repository.set_incomes(invoice, incomes)
