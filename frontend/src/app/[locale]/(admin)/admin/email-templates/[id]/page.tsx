import { SYSTEM_API_ENDPOINTS } from "@/modules/system/constants/api-endpoints";
import { EmailTemplateDetailView } from "@/modules/system/views/email-template/email-template-detail-view";
import { RecordHistoryView } from "@/modules/system/views/journal-entry/record-history-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.emailTemplates.detailTitle`.
 */
export const generateMetadata = createPageMetadata({ title: "system.emailTemplates.detailTitle" });

/**
 * Trang chi tiết mẫu email (Quản trị) kèm tab lịch sử thay đổi.
 *
 * @param props - Tham số route chứa `id`.
 * @param props.params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @returns EmailTemplateDetailView.
 */
export default async function AdminEmailTemplateDetailPage({
  params,
}: PageProps<"/[locale]/admin/email-templates/[id]">) {
  const { id } = await params;
  return (
    <EmailTemplateDetailView
      id={id}
      history={
        <RecordHistoryView
          path={`${SYSTEM_API_ENDPOINTS.emailTemplates}/${id}/history`}
          fieldPrefix="system.emailTemplates.fields"
        />
      }
    />
  );
}
