import { WarrantyClaimListView } from "@/modules/workspace/views/asset-warranty-claim/warranty-claim-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.warrantyClaims.title`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.warrantyClaims.title",
});

/**
 * Trang danh sách Phiếu bảo hành / sửa chữa thiết bị.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function WarrantyClaimsPage() {
  return <WarrantyClaimListView />;
}
