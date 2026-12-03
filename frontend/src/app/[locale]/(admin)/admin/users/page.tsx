import { UserListView } from "@/modules/system/views/user/user-list-view";
import { UserRoleFilterView } from "@/modules/system/views/user-role/user-role-filter-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.users`.
 */
export const generateMetadata = createPageMetadata({ title: "common.nav.users" });

/**
 * Trang danh sách người dùng.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function UsersPage() {
  return <UserListView roleFilter={<UserRoleFilterView />} />;
}
