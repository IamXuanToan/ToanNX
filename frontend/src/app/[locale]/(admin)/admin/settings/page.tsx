import { SystemSettingsView } from "@/modules/system/views/setting/system-settings-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.settings`.
 */
export const generateMetadata = createPageMetadata({ title: "common.nav.settings" });

/**
 * Trang quản lý cấu hình hệ thống.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function SettingsPage() {
  return <SystemSettingsView />;
}
