import { ShortLinkListView } from "@/modules/utilities/views/short-link/short-link-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.shortLinks`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.shortLinks" });

/**
 * Trang danh sách link rút gọn.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function ShortLinksPage() {
  return <ShortLinkListView />;
}
