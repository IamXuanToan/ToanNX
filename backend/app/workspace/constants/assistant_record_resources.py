"""Registry tài nguyên Client Portal mà Trợ lý thao tác qua tool chung `list_my_records` / `update_my_record`.

Thêm chức năng Portal mới không cần viết tool riêng: khai một dòng ở đây (model, service, quyền, serializer
validate của
API) + trang chi tiết; xóa thì thêm vào `DELETE_RESOURCE_PERMISSION_MAP`. Tài nguyên đã có tool riêng (nhắc
việc, link
rút gọn...) không khai lại.
"""

from app.finance.models.invoice import Invoice
from app.finance.models.invoice_type import InvoiceType
from app.finance.models.platform import Platform
from app.finance.permissions.invoice_permission import InvoicePermission
from app.finance.permissions.invoice_type_permission import InvoiceTypePermission
from app.finance.permissions.platform_permission import PlatformPermission
from app.finance.serializers.validates.invoice_type_update_validate_serializer import (
    InvoiceTypeUpdateValidateSerializer,
)
from app.finance.serializers.validates.invoice_update_validate_serializer import (
    InvoiceUpdateValidateSerializer,
)
from app.finance.serializers.validates.platform_update_validate_serializer import (
    PlatformUpdateValidateSerializer,
)
from app.system.models.attachment import Attachment
from app.system.models.email_template import EmailTemplate
from app.system.permissions.attachment_permission import AttachmentPermission
from app.system.permissions.email_template_permission import EmailTemplatePermission
from app.system.serializers.validates.attachment_update_validate_serializer import (
    AttachmentUpdateValidateSerializer,
)
from app.utilities.models.donation_transaction import DonationTransaction
from app.utilities.models.page_feedback import PageFeedback
from app.utilities.models.page_path import PagePath
from app.utilities.permissions.donation_permission import DonationPermission
from app.utilities.permissions.page_feedback_permission import PageFeedbackPermission
from app.utilities.permissions.page_path_permission import PagePathPermission
from app.utilities.serializers.validates.donation_toggle_validate_serializer import (
    DonationToggleValidateSerializer,
)
from app.utilities.serializers.validates.page_feedback_update_validate_serializer import (
    PageFeedbackUpdateValidateSerializer,
)
from app.workspace.models.subscription_payment import SubscriptionPayment
from app.workspace.models.subscription_provider import SubscriptionProvider
from app.workspace.models.workspace_option import WorkspaceOption
from app.workspace.permissions.subscription_payment_permission import SubscriptionPaymentPermission
from app.workspace.permissions.subscription_provider_permission import SubscriptionProviderPermission
from app.workspace.permissions.workspace_option_permission import WorkspaceOptionPermission
from app.workspace.serializers.validates.subscription_provider_update_validate_serializer import (
    SubscriptionProviderUpdateValidateSerializer,
)
from app.workspace.serializers.validates.workspace_option_update_validate_serializer import (
    WorkspaceOptionUpdateValidateSerializer,
)
from app.workspace.types.assistant_record_resource import AssistantRecordResource

ASSISTANT_RECORD_RESOURCES: dict[str, AssistantRecordResource] = {
    resource.key: resource
    for resource in (
        AssistantRecordResource(
            key="page_feedback",
            label="góp ý nhận được",
            model=PageFeedback,
            service_attr="page_feedback_service",
            read_permission=PageFeedbackPermission.READ.code,
            update_permission=PageFeedbackPermission.UPDATE.code,
            update_serializer=PageFeedbackUpdateValidateSerializer,
            owner_field="target_owner",
            title_fields=("target_title",),
            list_fields=("target_title", "feedback_type", "message", "status", "resolution_note"),
            search_fields=("target_title", "message"),
            detail_path="/ca-nhan/gop-y/{id}",
            note="Chỉ cập nhật trạng thái/ghi chú xử lý; gửi email cảm ơn thực hiện trên giao diện.",
        ),
        AssistantRecordResource(
            key="email_template",
            label="mẫu email cá nhân",
            model=EmailTemplate,
            service_attr="email_template_service",
            read_permission=EmailTemplatePermission.READ.code,
            title_fields=("name",),
            list_fields=("name", "code", "locale", "category", "subject", "status"),
            search_fields=("name", "code", "subject"),
            detail_path="/ca-nhan/mau-email/{id}",
            base_filter={
                "scope": EmailTemplate.Scope.PERSONAL,
                "category__in": (EmailTemplate.Category.FEEDBACK_THANKS, EmailTemplate.Category.CUSTOM),
            },
            note="Qua chat chỉ tra cứu mẫu cá nhân; tạo/sửa nội dung, xem trước trộn biến trên giao diện.",
        ),
        AssistantRecordResource(
            key="invoice_type",
            label="loại hóa đơn",
            model=InvoiceType,
            service_attr="invoice_type_service",
            read_permission=InvoiceTypePermission.READ.code,
            update_permission=InvoiceTypePermission.UPDATE.code,
            update_serializer=InvoiceTypeUpdateValidateSerializer,
            title_fields=("name",),
            list_fields=("name", "semantic_code", "is_active"),
            search_fields=("name",),
            ordering=("sort_order", "name"),
            detail_path="/ca-nhan/tai-chinh/hoa-don",
            note=(
                "Tạo mới tại nút cạnh ô chọn trên form. Ngữ nghĩa không đổi sau tạo; "
                "đang dùng thì tắt hoặc thay thế trên giao diện."
            ),
        ),
        AssistantRecordResource(
            key="subscription_provider",
            label="nhà cung cấp dịch vụ",
            model=SubscriptionProvider,
            service_attr="subscription_provider_service",
            read_permission=SubscriptionProviderPermission.READ.code,
            update_permission=SubscriptionProviderPermission.UPDATE.code,
            update_serializer=SubscriptionProviderUpdateValidateSerializer,
            title_fields=("name",),
            list_fields=("name", "default_manage_url", "is_active"),
            search_fields=("name",),
            ordering=("sort_order", "name"),
            detail_path="/ca-nhan/dich-vu",
            note=(
                "Tạo mới tại nút cạnh ô chọn trên form. Ngữ nghĩa không đổi sau tạo; "
                "đang dùng thì tắt hoặc thay thế trên giao diện."
            ),
        ),
        AssistantRecordResource(
            key="workspace_option",
            label="danh mục cá nhân",
            model=WorkspaceOption,
            service_attr="workspace_option_service",
            read_permission=WorkspaceOptionPermission.READ.code,
            update_permission=WorkspaceOptionPermission.UPDATE.code,
            update_serializer=WorkspaceOptionUpdateValidateSerializer,
            title_fields=("name",),
            list_fields=("name", "kind", "semantic_code", "is_active"),
            search_fields=("name",),
            ordering=("sort_order", "name"),
            detail_path="/ca-nhan/thiet-bi",
            note=(
                "Tạo mới tại nút cạnh ô chọn trên form. Ngữ nghĩa không đổi sau tạo; "
                "đang dùng thì tắt hoặc thay thế trên giao diện."
            ),
        ),
        AssistantRecordResource(
            key="invoice",
            label="hóa đơn / chứng từ",
            model=Invoice,
            service_attr="invoice_service",
            read_permission=InvoicePermission.READ.code,
            update_permission=InvoicePermission.UPDATE.code,
            update_serializer=InvoiceUpdateValidateSerializer,
            title_fields=("number", "issuer"),
            list_fields=("doc_type", "number", "issuer", "issued_on", "amount", "tax_amount", "note"),
            search_fields=("number", "issuer", "issuer_tax_code", "note"),
            ordering=("-issued_on", "-created_at"),
            detail_path="/ca-nhan/tai-chinh/hoa-don/{id}",
            note="Tạo hóa đơn cần tải file chứng từ nên làm trên giao diện; qua chat chỉ xem/sửa/xóa.",
        ),
        AssistantRecordResource(
            key="platform",
            label="nền tảng thu nhập",
            model=Platform,
            service_attr="platform_service",
            read_permission=PlatformPermission.READ.code,
            update_permission=PlatformPermission.UPDATE.code,
            update_serializer=PlatformUpdateValidateSerializer,
            title_fields=("name",),
            list_fields=("name", "code", "is_active", "note"),
            search_fields=("name", "code", "note"),
            ordering=("name",),
            detail_path="/ca-nhan/tai-chinh/nen-tang/{id}",
        ),
        AssistantRecordResource(
            key="donation",
            label="giao dịch ủng hộ",
            model=DonationTransaction,
            service_attr="donation_service",
            read_permission=DonationPermission.READ.code,
            update_permission=DonationPermission.UPDATE.code,
            update_serializer=DonationToggleValidateSerializer,
            title_fields=("donor_title",),
            list_fields=("donor_title", "amount", "message", "received_at", "is_hidden"),
            search_fields=("donor_title", "message"),
            ordering=("-received_at",),
            detail_path="/ca-nhan/quyen-gop",
            note="Chỉ ẩn/hiện bình luận (`is_hidden`); giao dịch đến từ SePay nên không tạo/xóa.",
        ),
        AssistantRecordResource(
            key="file",
            label="file trong thư viện",
            model=Attachment,
            service_attr="attachment_service",
            read_permission=AttachmentPermission.FILE_READ.code,
            update_permission=AttachmentPermission.FILE_UPDATE.code,
            update_serializer=AttachmentUpdateValidateSerializer,
            owner_field="created_by",
            title_fields=("original_name",),
            list_fields=("original_name", "content_type", "size", "visibility", "created_at"),
            search_fields=("original_name", "alt_text"),
            detail_path="/ca-nhan/thu-vien",
            base_filter={"purged_at__isnull": True},
            note="Tải file lên làm trên giao diện; qua chat xem, đổi tên/mô tả, xóa.",
        ),
        AssistantRecordResource(
            key="subscription_payment",
            label="lần thanh toán dịch vụ",
            model=SubscriptionPayment,
            service_attr="subscription_payment_service",
            read_permission=SubscriptionPaymentPermission.READ.code,
            title_fields=("subscription__name",),
            list_fields=("subscription__name", "paid_on", "period_from", "period_to", "amount_vnd", "note"),
            search_fields=("subscription__name", "note"),
            ordering=("-paid_on",),
            detail_path="/ca-nhan/gia-han",
            note="Ghi lần thanh toán mới dùng `renew_subscription`.",
        ),
        AssistantRecordResource(
            key="page_path",
            label="đường dẫn giữa của trang",
            model=PagePath,
            service_attr="page_path_service",
            read_permission=PagePathPermission.PATH_READ.code,
            owner_field="",
            title_fields=("segment",),
            list_fields=("segment", "name", "description", "is_active"),
            search_fields=("segment", "name"),
            ordering=("position", "segment"),
            base_filter={"is_active": True},
            note="Dùng chung toàn hệ thống; đổi đường dẫn giữa của trang bằng `update_page(path_segment)`.",
        ),
    )
}
