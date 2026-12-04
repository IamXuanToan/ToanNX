import { WarrantyClaimCreateView } from "@/modules/workspace/views/asset-warranty-claim/warranty-claim-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `workspace.warrantyClaims.createTitle`.
 */
export const generateMetadata = createPageMetadata({
  title: "workspace.warrantyClaims.createTitle",
});

/**
 * Trang tạo Phiếu bảo hành / sửa chữa thiết bị mới.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function WarrantyClaimCreatePage() {
  return <WarrantyClaimCreateView />;
}
