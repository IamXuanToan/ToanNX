import { WebhookListView } from "@/modules/system/views/webhook/webhook-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.webhooks.title`.
 */
export const generateMetadata = createPageMetadata({ title: "system.webhooks.title" });

/**
 * Trang danh mục webhook của hệ thống.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function WebhooksPage() {
  return <WebhookListView />;
}
