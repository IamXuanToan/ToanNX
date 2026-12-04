import type { AffiliateItem } from "../types/page.types";

/**
 * Các giá trị hợp lệ của `affiliate-item-display`: `product`, `website`, `shop`.
 */
export type AffiliateItemKind = "product" | "website" | "shop";

/**
 * Phân loại hiển thị, giữ tương thích liên kết đã lưu trước khi có lựa chọn website/shop.
 *
 * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
 * @returns Mã AffiliateItemKind suy ra từ dữ liệu sản phẩm và loại nội dung đang dùng.
 */
export function getAffiliateItemKind(
  item: Pick<AffiliateItem, "displayMode" | "linkType">,
): AffiliateItemKind {
  return item.displayMode === "link" ? (item.linkType === "shop" ? "shop" : "website") : "product";
}
