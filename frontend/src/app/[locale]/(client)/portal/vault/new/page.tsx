import { VaultItemCreateView } from "@/modules/workspace/views/vault-item/vault-item-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.vault.createTitle`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.vault.createTitle",
});

/**
 * Trang thêm mục Két sắt bí mật.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function VaultCreatePage() {
  return <VaultItemCreateView />;
}
