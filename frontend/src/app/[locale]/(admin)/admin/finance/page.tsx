import { FinanceDashboardView } from "@/modules/finance/views/dashboard/finance-dashboard-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `finance.nav.dashboard`.
 */
export const generateMetadata = createPageMetadata({ title: "finance.nav.dashboard" });

/**
 * Tổng quan tài chính.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <FinanceDashboardView />;
}
