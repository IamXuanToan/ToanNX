import { SessionListView } from "@/modules/system/views/auth-session/session-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.sessions`.
 */
export const generateMetadata = createPageMetadata({ title: "common.nav.sessions" });

/**
 * Trang quản trị phiên.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function SessionsPage() {
  return <SessionListView />;
}
