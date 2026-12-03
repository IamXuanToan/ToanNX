import { ExchangeRateCreateView } from "@/modules/system/views/exchange-rate/exchange-rate-create-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `system.exchangeRates.title`.
 */
export const generateMetadata = createPageMetadata({ title: "system.exchangeRates.title" });

/**
 * Ghép View `ExchangeRateCreateView` với tham số route của trang.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export default function Page() {
  return <ExchangeRateCreateView />;
}
