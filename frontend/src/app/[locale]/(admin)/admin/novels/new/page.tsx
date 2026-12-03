import { NovelCreateView } from "@/modules/novel/views/novel/novel-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `novel.nav.novels`.
 */
export const generateMetadata = createPageMetadata({ title: "novel.nav.novels" });

/**
 * Ghép View `NovelCreateView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminNovelCreatePage() {
  return <NovelCreateView />;
}
