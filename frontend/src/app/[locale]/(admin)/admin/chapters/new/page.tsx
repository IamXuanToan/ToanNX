import { ChapterCreateView } from "@/modules/novel/views/chapter/chapter-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.chapters`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.chapters" });

/**
 * Ghép View `ChapterCreateView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminChapterCreatePage() {
  return <ChapterCreateView />;
}
