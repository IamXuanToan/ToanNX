import { JournalListView } from "@/modules/system/views/journal-entry/journal-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.journal.nav.entries`.
 */
export const generateMetadata = createPageMetadata({ title: "system.journal.nav.entries" });

/**
 * Trang nhật ký thay đổi toàn hệ thống.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function JournalPage() {
  return <JournalListView />;
}
