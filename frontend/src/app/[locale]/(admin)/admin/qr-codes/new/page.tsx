import { QrCodeCreateView } from "@/modules/utilities/views/qr-code/qr-code-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `utilities.qrCodes.create`.
 */
export const generateMetadata = createPageMetadata({ title: "utilities.qrCodes.create" });

/**
 * Trang tạo mã QR (module Tiện ích).
 *
 * @returns QrCodeCreateView.
 */
export default function QrCodeCreatePage() {
  return <QrCodeCreateView />;
}
