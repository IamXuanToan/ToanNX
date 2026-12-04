"""Tool chung `list_my_records` / `update_my_record`: đọc & sửa mọi tài nguyên Client Portal khai trong
registry.

Luật giống hệt API giao diện: quyền RBAC theo từng tài nguyên, dữ liệu sửa đi qua serializer validate của
chính API,
và luôn ép lọc chủ sở hữu = người đang chat (kể cả superuser/`manage_all`).
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Any

from django.db.models import Q

from app.finance.services.invoice_service import InvoiceService
from app.finance.services.invoice_type_service import InvoiceTypeService
from app.finance.services.platform_service import PlatformService
from app.system.services.attachment_service import AttachmentService
from app.system.services.email_template_service import EmailTemplateService
from app.utilities.services.donation_transaction_service import DonationTransactionService
from app.utilities.services.page_feedback_service import PageFeedbackService
from app.utilities.services.page_path_service import PagePathService
from app.workspace.constants.assistant_record_resources import ASSISTANT_RECORD_RESOURCES
from app.workspace.constants.workspace_defaults import AI_TOOL_ITEM_LIMIT
from app.workspace.services.subscription_payment_service import SubscriptionPaymentService
from app.workspace.services.subscription_provider_service import SubscriptionProviderService
from app.workspace.services.workspace_option_service import WorkspaceOptionService
from app.workspace.types.assistant_record_resource import AssistantRecordResource


class AssistantRecordToolsService:
    """Đọc/sửa tài nguyên Portal theo registry; không có tool riêng cho từng loại."""

    def __init__(
        self,
        invoice_service: InvoiceService | None = None,
        platform_service: PlatformService | None = None,
        donation_service: DonationTransactionService | None = None,
        attachment_service: AttachmentService | None = None,
        subscription_payment_service: SubscriptionPaymentService | None = None,
        page_path_service: PagePathService | None = None,
    ) -> None:
        """Khởi tạo service của từng tài nguyên trong registry (tên thuộc tính khớp `service_attr`).

        Args:
            invoice_service: Service `InvoiceService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `InvoiceService` mặc định.
            platform_service: Service `PlatformService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `PlatformService` mặc định.
            donation_service: Service `DonationTransactionService` cung cấp nghiệp vụ phụ thuộc. None để khởi
                tạo `DonationTransactionService` mặc định.
            attachment_service: Service `AttachmentService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `AttachmentService` mặc định.
            subscription_payment_service: Service `SubscriptionPaymentService` cung cấp nghiệp vụ phụ thuộc.
                None để khởi tạo `SubscriptionPaymentService` mặc định.
            page_path_service: Service `PagePathService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `PagePathService` mặc định.
        """
        self.workspace_option_service = WorkspaceOptionService()
        self.subscription_provider_service = SubscriptionProviderService()
        self.invoice_type_service = InvoiceTypeService()
        self.invoice_service = invoice_service or InvoiceService()
        self.platform_service = platform_service or PlatformService()
        self.donation_service = donation_service or DonationTransactionService()
        self.attachment_service = attachment_service or AttachmentService()
        self.subscription_payment_service = subscription_payment_service or SubscriptionPaymentService()
        self.page_path_service = page_path_service or PagePathService()
        self.email_template_service = EmailTemplateService()
        self.page_feedback_service = PageFeedbackService()

    def readable_resources(self, actor: Any) -> list[str]:
        """Tài nguyên người dùng có quyền đọc (để mô tả tool).

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.

        Returns:
            Các khóa tài nguyên actor có quyền đọc, giữ thứ tự khai báo trong ASSISTANT_RECORD_RESOURCES.
        """
        return [
            key
            for key, resource in ASSISTANT_RECORD_RESOURCES.items()
            if self._can(actor, resource.read_permission)
        ]

    def list_records(self, actor: Any, args: dict[str, Any]) -> dict[str, Any]:
        """Liệt kê tối đa 15 bản ghi của chính người dùng, lọc theo từ khóa (`query`).

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            args: Tham số vị trí chuyển tiếp cho hàm được bọc hoặc lệnh quản lý.

        Returns:
            Dict kết quả gồm các khóa `ok`, `resource`, `label`, `total_count`, `items`, `note`, `error`.
        """
        resource, error = self._resource(args)
        if resource is None:
            return {"ok": False, "error": error}
        if not self._can(actor, resource.read_permission):
            return {"ok": False, "error": f"Bạn chưa được cấp quyền `{resource.read_permission}`."}
        queryset = getattr(self, resource.service_attr).get_queryset_for(actor)
        if resource.owner_field:
            queryset = queryset.filter(**{resource.owner_field: actor.pk})
        if resource.base_filter:
            queryset = queryset.filter(**resource.base_filter)
        query = str(args.get("query") or "").strip()
        if query and resource.search_fields:
            condition = Q()
            for field_name in resource.search_fields:
                condition |= Q(**{f"{field_name}__unaccent__icontains": query})
            queryset = queryset.filter(condition)
        total = queryset.count()
        rows = list(queryset.order_by(*resource.ordering)[:AI_TOOL_ITEM_LIMIT])
        return {
            "ok": True,
            "resource": resource.key,
            "label": resource.label,
            "total_count": total,
            "items": [self._serialize(resource, row) for row in rows],
            "note": resource.note,
        }

    def update_record(self, actor: Any, args: dict[str, Any]) -> dict[str, Any]:
        """Sửa một bản ghi của chính người dùng; dữ liệu kiểm bằng serializer validate của API.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            args: Tham số vị trí chuyển tiếp cho hàm được bọc hoặc lệnh quản lý.

        Returns:
            Dict kết quả gồm các khóa `ok`, `updated`, `error`, `details`.
        """
        resource, error = self._resource(args)
        if resource is None:
            return {"ok": False, "error": error}
        if resource.update_serializer is None or not resource.update_permission:
            return {"ok": False, "error": f"Không sửa {resource.label} qua Trợ lý. {resource.note}".strip()}
        if not self._can(actor, resource.update_permission):
            return {"ok": False, "error": f"Bạn chưa được cấp quyền `{resource.update_permission}`."}
        record_id = str(args.get("record_id") or "").strip()
        fields = args.get("fields")
        if not record_id or not isinstance(fields, dict) or not fields:
            return {"ok": False, "error": "Cần `record_id` và `fields` (các trường muốn sửa)."}
        serializer = resource.update_serializer(data=fields, partial=True)
        writable = {name for name, field in serializer.fields.items() if not field.read_only}
        unsupported = set(fields) - writable
        if unsupported:
            return {
                "ok": False,
                "error": "Có trường không hỗ trợ cập nhật.",
                "details": {name: ["Trường không được phép sửa."] for name in sorted(unsupported)},
            }
        if not serializer.is_valid():
            return {"ok": False, "error": "Dữ liệu không hợp lệ.", "details": serializer.errors}
        if not serializer.validated_data:
            return {"ok": False, "error": "Không có trường hợp lệ để cập nhật."}
        service = getattr(self, resource.service_attr)
        record = service.get_for_write(actor, record_id)
        if resource.owner_field and getattr(record, f"{resource.owner_field}_id", None) != actor.pk:
            return {"ok": False, "error": f"Chỉ được sửa {resource.label} của chính bạn."}
        if (
            resource.base_filter
            and not service.get_queryset_for(actor).filter(pk=record.pk, **resource.base_filter).exists()
        ):
            return {"ok": False, "error": "Bản ghi không nằm trong phạm vi được phép sửa qua Trợ lý."}
        updated = service.update(actor, record.pk, dict(serializer.validated_data))
        return {"ok": True, "updated": {"resource": resource.key, **self._serialize(resource, updated)}}

    # ------------------------------------------------------------------ Nội bộ
    def _resource(self, args: dict[str, Any]) -> tuple[AssistantRecordResource | None, str]:
        """Tra đặc tả tài nguyên cá nhân trong registry công cụ dùng chung.

        Args:
            args: Tham số vị trí chuyển tiếp cho hàm được bọc hoặc lệnh quản lý.

        Returns:
            Tuple theo thứ tự (resource, '').
        """
        key = str(args.get("resource") or "").strip()
        resource = ASSISTANT_RECORD_RESOURCES.get(key)
        if resource is None:
            return (
                None,
                f"Loại dữ liệu '{key}' không hỗ trợ. Hợp lệ: {', '.join(ASSISTANT_RECORD_RESOURCES)}.",
            )
        return resource, ""

    def _can(self, actor: Any, permission: str) -> bool:
        """Kiểm quyền hành động trên tài nguyên trước khi công cụ truy cập dữ liệu.

        Args:
            actor: Người dùng thực hiện thao tác, dùng để kiểm quyền và phạm vi bản ghi.
            permission: Mã quyền IAM cần kiểm với actor.

        Returns:
            True khi actor có quyền thao tác đã yêu cầu trên tài nguyên cá nhân.
        """
        return bool(getattr(actor, "is_superuser", False) or (permission and actor.has_perm(permission)))

    def _serialize(self, resource: AssistantRecordResource, row: Any) -> dict[str, Any]:
        """Chuyển bản ghi cá nhân thành dữ liệu phản hồi cho công cụ dùng chung.

        Args:
            resource: Đặc tả tài nguyên cá nhân trong registry của Trợ lý AI.
            row: Một dòng dữ liệu nguồn để chuẩn hóa hoặc tổng hợp.

        Returns:
            Dữ liệu bản ghi cá nhân được chọn field và chuyển sang kiểu JSON cho kết quả công cụ.
        """
        data: dict[str, Any] = {"id": str(row.pk)}
        for field_path in resource.list_fields:
            data[field_path.replace("__", "_")] = self._value(row, field_path)
        title_parts = [str(self._value(row, name) or "") for name in resource.title_fields]
        data["title"] = " — ".join(part for part in title_parts if part) or str(row)
        return data

    def _value(self, row: Any, field_path: str) -> Any:
        """Chuyển giá trị trường model sang kiểu dữ liệu dùng được trong phản hồi JSON.

        Args:
            row: Một dòng dữ liệu nguồn để chuẩn hóa hoặc tổng hợp.
            field_path: Đường dẫn trường cần dùng khi kiểm dữ liệu từ kết quả công cụ.

        Returns:
            Giá trị field đã đổi sang kiểu JSON phù hợp, giữ None khi trường không có dữ liệu.
        """
        current: Any = row
        parts = field_path.split("__")
        for index, part in enumerate(parts):
            if current is None:
                return None
            display = getattr(current, f"get_{part}_display", None)
            if index == len(parts) - 1 and callable(display):
                return display()
            current = getattr(current, part, None)
        if isinstance(current, datetime | date):
            return current.isoformat()
        if isinstance(current, Decimal):
            return str(current)
        return current
