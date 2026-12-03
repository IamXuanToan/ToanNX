import { getAffiliatePlatformName } from "../constants/affiliate-platforms";
import { AFFILIATE_BUTTON_LABEL_MAX_LENGTH } from "../constants/page-constants";
import type { AffiliatePlatformConfig } from "../types/page.types";
import type { AffiliateItemKind } from "./affiliate-item-display";

/**
 * Nhãn tự động dùng chung giữa form và card; nội dung tự nhập được ưu tiên ở caller.
 *
 * @param kind - Loại nội dung mới: sản phẩm, website hoặc cửa hàng.
 * @param platform - Mã nơi bán của nội dung đang tạo nhãn nút.
 * @param platforms - Danh sách nơi bán riêng của trang, theo thứ tự ưu tiên nhận diện.
 * @param translate - Hàm dịch các nhãn nút và tên nơi bán tùy chỉnh theo ngôn ngữ hiện tại.
 * @returns Nhãn theo loại nội dung và nơi bán, được giới hạn độ dài cho nút.
 */
export function getAffiliateButtonLabel(
  kind: AffiliateItemKind,
  platform: string,
  platforms: AffiliatePlatformConfig[],
  translate: (
    key: "visitWebsite" | "visitShop" | "viewProduct" | "buyAt" | "platformCustom",
    values?: { platform: string },
  ) => string,
): string {
  if (kind === "website") return translate("visitWebsite");
  if (kind === "shop") return translate("visitShop");
  if (!platform || platform === "custom") return translate("viewProduct");
  const label = translate("buyAt", {
    platform: getAffiliatePlatformName(platform, platforms, translate("platformCustom")),
  });
  const characters = Array.from(label);
  return characters.length > AFFILIATE_BUTTON_LABEL_MAX_LENGTH
    ? `${characters
        .slice(0, AFFILIATE_BUTTON_LABEL_MAX_LENGTH - 1)
        .join("")
        .trimEnd()}…`
    : label;
}
