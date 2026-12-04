import { CurrencyCreateView } from "@/modules/system/views/currency/currency-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.currencies.title`.
 */
export const generateMetadata = createPageMetadata({ title: "system.currencies.title" });

/**
 * Ghép View `CurrencyCreateView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <CurrencyCreateView />;
}
