import { SubscriptionListView } from "@/modules/workspace/views/subscription/subscription-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.subscriptions.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.subscriptions.title",
});

/**
 * Trang danh sách Dịch vụ định kỳ.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function SubscriptionsPage() {
  return <SubscriptionListView />;
}
