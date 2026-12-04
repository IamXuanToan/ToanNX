import { PermissionListView } from "@/modules/system/views/permission/permission-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.permissions`.
 */
export const generateMetadata = createPageMetadata({ title: "common.nav.permissions" });

/**
 * Trang danh mục quyền.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function PermissionsPage() {
  return <PermissionListView />;
}
