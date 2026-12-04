import { DonationListView } from "@/modules/utilities/views/donation/donation-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.donations`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.donations" });

/**
 * Trang quản lý quyên góp toàn sàn (Admin).
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminDonationsPage() {
  return <DonationListView />;
}
