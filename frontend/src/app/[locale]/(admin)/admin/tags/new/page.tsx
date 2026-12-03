import { TagCreateView } from "@/modules/novel/views/tag/tag-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.tags`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.tags" });

/**
 * Ghép View `TagCreateView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminTagCreatePage() {
  return <TagCreateView />;
}
