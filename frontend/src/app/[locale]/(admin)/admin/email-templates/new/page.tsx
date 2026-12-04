import { EmailTemplateCreateView } from "@/modules/system/views/email-template/email-template-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.emailTemplates.createTitle`.
 */
export const generateMetadata = createPageMetadata({ title: "system.emailTemplates.createTitle" });

/**
 * Trang tạo mới mẫu email (Quản trị).
 *
 * @returns EmailTemplateCreateView.
 */
export default function AdminEmailTemplateCreatePage() {
  return <EmailTemplateCreateView />;
}
