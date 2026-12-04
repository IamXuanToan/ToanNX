import { PortalDonationView } from "@/modules/portal/views/donation/portal-donation-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `portal.navigation.donations`.
 */
export const generateMetadata = createPageMetadata({ title: "portal.navigation.donations" });

/**
 * Trang Thống kê Quyên góp cá nhân (Client Portal).
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PortalDonationsPage() {
  return <PortalDonationView />;
}
