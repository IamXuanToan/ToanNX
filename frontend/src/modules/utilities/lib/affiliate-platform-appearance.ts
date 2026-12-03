import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";

import { AFFILIATE_PLATFORM_BRANDS } from "../constants/affiliate-platform-brands";
import { resolvePageAffiliatePlatforms } from "../constants/affiliate-platforms";
import type { AffiliateContentConfig } from "../types/page.types";
import { getContrastingTextColor } from "./page-theme";

/**
 * Ưu tiên nhận diện chủ trang đã đặt; bổ sung màu/logo mặc định theo sàn hoặc domain chính xác.
 *
 * @param code - Mã nơi bán cần phân giải từ cấu hình trang hoặc danh mục mặc định.
 * @param config - Cấu hình nội dung trang, gồm danh sách nơi bán nếu chủ trang đã khai báo.
 * @param config.profile - Dữ liệu hồ sơ được cung cấp cho phần hiển thị.
 * @param config.categories - Các danh mục dùng để nhóm hoặc chọn phần tử.
 * @param config.platforms - Các nền tảng cần biểu diễn hoặc dùng làm lựa chọn.
 * @param config.items - Danh sách phần tử nguồn cần hiển thị hoặc xử lý.
 * @returns Màu, màu chữ tương phản, URL icon/dự phòng và website đã kiểm an toàn.
 */
export function resolveAffiliatePlatformAppearance(
  code: string,
  config: Partial<AffiliateContentConfig>,
) {
  const platform = resolvePageAffiliatePlatforms(config).find((entry) => entry.code === code);
  const website = toSafeHttpUrl(platform?.websiteUrl, { allowRelative: false });
  const hostname = website ? new URL(website).hostname.toLowerCase() : "";
  const brand =
    (Object.hasOwn(AFFILIATE_PLATFORM_BRANDS, code)
      ? AFFILIATE_PLATFORM_BRANDS[code]
      : undefined) ??
    Object.values(AFFILIATE_PLATFORM_BRANDS).find(
      (entry) => hostname === entry.hostname || hostname.endsWith(`.${entry.hostname}`),
    );
  const color = /^#[\da-f]{6}$/i.test(platform?.color ?? "") ? platform!.color : brand?.color;
  return {
    color,
    foreground: color ? getContrastingTextColor(color) : undefined,
    iconUrl: toSafeImageSrc(platform?.iconUrl) || brand?.iconUrl,
    fallbackIconUrl: brand?.iconUrl,
    website,
  };
}
