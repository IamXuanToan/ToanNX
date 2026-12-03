import { ShortLinkCreateView } from "@/modules/utilities/views/short-link/short-link-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.shortLinks.create`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.shortLinks.create" });

/**
 * Trang tạo link rút gọn.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function ShortLinkCreatePage() {
  return <ShortLinkCreateView />;
}
