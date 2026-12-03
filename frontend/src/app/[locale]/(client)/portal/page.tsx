import { PortalDashboardView } from "@/modules/portal/views/dashboard/portal-dashboard-view";

/**
 * Ghép View `PortalDashboardView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PortalDashboardPage() {
  return <PortalDashboardView />;
}
