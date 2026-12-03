import { AuthorCreateView } from "@/modules/novel/views/author/author-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.authors`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.authors" });

/**
 * Ghép View `AuthorCreateView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminAuthorCreatePage() {
  return <AuthorCreateView />;
}
