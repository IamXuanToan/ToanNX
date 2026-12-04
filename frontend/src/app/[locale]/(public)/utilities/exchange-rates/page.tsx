import { ExchangeConverterView } from "@/modules/home/views/utilities/exchange-converter-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.exchangeRates`.
 */
export const generateMetadata = createPageMetadata({
  title: "common.nav.exchangeRates",
  index: false,
});

/**
 * Trang tiện ích Tỷ giá & Quy đổi đa quốc gia (noindex).
 *
 * @returns ExchangeConverterView.
 */
export default function PublicExchangeRatesPage() {
  return <ExchangeConverterView />;
}
