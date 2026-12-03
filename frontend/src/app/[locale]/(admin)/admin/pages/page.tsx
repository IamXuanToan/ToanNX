import { PageListView } from "@/modules/utilities/views/page/page-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.pages`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.pages" });

/**
 * Trang danh sách trang công khai.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function CustomPagesPage() {
  return <PageListView />;
}
