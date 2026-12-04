import { RoleListView } from "@/modules/system/views/role/role-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.roles`.
 */
export const generateMetadata = createPageMetadata({ title: "common.nav.roles" });

/**
 * Trang danh sách vai trò.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function RolesPage() {
  return <RoleListView />;
}
