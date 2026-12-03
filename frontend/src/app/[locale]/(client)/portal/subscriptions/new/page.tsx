import { SubscriptionCreateView } from "@/modules/workspace/views/subscription/subscription-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.subscriptions.createTitle`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.subscriptions.createTitle",
});

/**
 * Trang tạo Dịch vụ định kỳ mới.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function SubscriptionCreatePage() {
  return <SubscriptionCreateView />;
}
