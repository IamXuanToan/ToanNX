import { GoldCryptoView } from "@/modules/home/views/utilities/gold-crypto-view";
import { createPageMetadata } from "@/shares/lib/seo";

export const generateMetadata = createPageMetadata({
  title: "common.nav.goldPrice",
  index: false,
});

/**
 * Trang tiện ích Giá vàng & Crypto (noindex).
 *
 * @returns GoldCryptoView.
 */
export default function PublicGoldPricePage() {
  return <GoldCryptoView />;
}
