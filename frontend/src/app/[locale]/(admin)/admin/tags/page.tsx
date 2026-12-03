import { TagListView } from "@/modules/novel/views/tag/tag-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.tags`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.tags" });

/**
 * Ghép View `TagListView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminTagListPage() {
  return <TagListView />;
}
