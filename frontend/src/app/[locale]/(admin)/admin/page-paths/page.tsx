import { PagePathListView } from "@/modules/utilities/views/page-path/page-path-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.pagePaths`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.pagePaths" });

/**
 * Trang danh sách đường dẫn giữa.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PagePathsPage() {
  return <PagePathListView />;
}
