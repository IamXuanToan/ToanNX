import { PlatformListView } from "@/modules/finance/views/platform/platform-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `finance.nav.platforms`.
 */
export const generateMetadata = createPageMetadata({ title: "finance.nav.platforms" });

/**
 * Danh sách nền tảng cá nhân.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <PlatformListView />;
}
