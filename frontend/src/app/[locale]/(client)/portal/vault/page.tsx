import { VaultItemListView } from "@/modules/workspace/views/vault-item/vault-item-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.vault.title`.
 */
export const generateMetadata = createPageMetadata({ title: "workspace.vault.title" });

/**
 * Trang danh sách Két sắt bí mật.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function VaultPage() {
  return <VaultItemListView />;
}
