import { FinanceReportView } from "@/modules/finance/views/finance-report/finance-report-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `finance.nav.reports`.
 */
export const generateMetadata = createPageMetadata({ title: "finance.nav.reports" });

/**
 * Báo cáo tài chính cá nhân.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <FinanceReportView />;
}
