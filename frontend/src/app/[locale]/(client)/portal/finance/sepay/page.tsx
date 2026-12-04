import { SepayView } from "@/modules/finance/views/sepay-connection/sepay-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `finance.nav.sepay`.
 */
export const generateMetadata = createPageMetadata({ title: "finance.nav.sepay" });

/**
 * Kết nối SePay cá nhân.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <SepayView />;
}
