import { AuthorListView } from "@/modules/novel/views/author/author-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.authors`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.authors" });

/**
 * Ghép View `AuthorListView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminAuthorListPage() {
  return <AuthorListView />;
}
