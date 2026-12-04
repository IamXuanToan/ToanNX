import { AssetListView } from "@/modules/workspace/views/asset/asset-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.assets.title`.
 */
export const generateMetadata = createPageMetadata({ title: "workspace.assets.title" });

/**
 * Trang danh sách Thiết bị & Tài sản cá nhân.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AssetsPage() {
  return <AssetListView />;
}
