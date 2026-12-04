import { PageCreateView } from "@/modules/utilities/views/page/page-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.customPages.pages.create`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.customPages.pages.create" });

/**
 * Trang tạo trang công khai.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function CustomPageCreatePage() {
  return <PageCreateView />;
}
