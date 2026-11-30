import type { AffiliateItem } from "../types/page.types";

export type AffiliateItemKind = "product" | "website" | "shop";

/** Phân loại hiển thị, giữ tương thích liên kết đã lưu trước khi có lựa chọn website/shop. */
export function getAffiliateItemKind(
  item: Pick<AffiliateItem, "displayMode" | "linkType">,
): AffiliateItemKind {
  return item.displayMode === "link" ? (item.linkType === "shop" ? "shop" : "website") : "product";
}
