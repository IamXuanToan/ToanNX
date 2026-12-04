import { ModuleLauncherView } from "@/modules/manage-app/views/launcher/module-launcher-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.modulesLabel`.
 */
export const generateMetadata = createPageMetadata({ title: "common.nav.modulesLabel" });

/**
 * Màn chọn module của khu vực quản trị.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AdminHomePage() {
  return <ModuleLauncherView />;
}
