import { GenreListView } from "@/modules/novel/views/genre/genre-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.genres`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.genres" });

/**
 * Ghép View `GenreListView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminGenreListPage() {
  return <GenreListView />;
}
