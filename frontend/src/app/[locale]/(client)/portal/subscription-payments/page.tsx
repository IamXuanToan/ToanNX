import { SubscriptionPaymentListView } from "@/modules/workspace/views/subscription-payment/subscription-payment-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.subscriptionPayments.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.subscriptionPayments.title",
});

/**
 * Trang Lịch sử thanh toán gia hạn dịch vụ.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function SubscriptionPaymentsPage() {
  return <SubscriptionPaymentListView />;
}
