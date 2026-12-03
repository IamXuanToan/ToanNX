import { IncomeListView } from "@/modules/finance/views/income/income-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `finance.nav.incomes`.
 */
export const generateMetadata = createPageMetadata({ title: "finance.nav.incomes" });

/**
 * Danh sách thu nhập cá nhân.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <IncomeListView />;
}
