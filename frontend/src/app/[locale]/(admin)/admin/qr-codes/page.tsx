import { QrCodeListView } from "@/modules/utilities/views/qr-code/qr-code-list-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.nav.qrCodes`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.nav.qrCodes" });

/**
 * Trang danh sách mã QR.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function QrCodesPage() {
  return <QrCodeListView />;
}
