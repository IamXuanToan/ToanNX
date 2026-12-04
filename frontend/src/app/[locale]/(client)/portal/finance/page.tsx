import { PortalDashboardView } from "@/modules/portal/views/dashboard/portal-dashboard-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `portal.navigation.dashboard`.
 */
export const generateMetadata = createPageMetadata({ title: "portal.navigation.dashboard" });

/**
 * Tổng quan hợp nhất trong Client Portal.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <PortalDashboardView />;
}
