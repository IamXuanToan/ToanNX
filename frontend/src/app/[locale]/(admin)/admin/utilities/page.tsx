import { UtilitiesDashboardView } from "@/modules/utilities/views/utilities-dashboard/utilities-dashboard-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.dashboard`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.dashboard" });

/**
 * Trang Dashboard tổng quan module Tiện ích (Admin).
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function UtilitiesDashboardPage() {
  return <UtilitiesDashboardView />;
}
