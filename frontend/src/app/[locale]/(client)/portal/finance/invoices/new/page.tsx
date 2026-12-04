import { InvoiceCreateView } from "@/modules/finance/views/invoice/invoice-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `finance.nav.invoices`.
 */
export const generateMetadata = createPageMetadata({ title: "finance.nav.invoices" });

/**
 * Tạo mới hóa đơn cá nhân.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <InvoiceCreateView />;
}
