import { CallbackListView } from "@/modules/system/views/callback/callback-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.callbacks.title`.
 */
export const generateMetadata = createPageMetadata({ title: "system.callbacks.title" });

/**
 * Trang danh mục URL callback (OAuth).
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function CallbacksPage() {
  return <CallbackListView />;
}
