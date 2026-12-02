import { ExchangeConverterView } from "@/modules/home/views/utilities/exchange-converter-view";
import { createPageMetadata } from "@/shares/lib/seo";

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
