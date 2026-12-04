import { PagePathCreateView } from "@/modules/utilities/views/page-path/page-path-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.customPages.paths.create`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.customPages.paths.create" });

/**
 * Trang tạo đường dẫn giữa.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PagePathCreatePage() {
  return <PagePathCreateView />;
}
