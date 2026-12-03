import { AssetCreateView } from "@/modules/workspace/views/asset/asset-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.assets.createTitle`.
 */
export const generateMetadata = createPageMetadata({ title: "workspace.assets.createTitle" });

/**
 * Trang tạo Thiết bị cá nhân mới.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function AssetCreatePage() {
  return <AssetCreateView />;
}
