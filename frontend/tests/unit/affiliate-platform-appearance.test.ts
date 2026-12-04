import { describe, expect, it } from "vitest";

import { AFFILIATE_PLATFORM_BRANDS } from "@/modules/utilities/constants/affiliate-platform-brands";
import { resolveAffiliatePlatformAppearance } from "@/modules/utilities/lib/affiliate-platform-appearance";
import { getContrastingTextColor } from "@/modules/utilities/lib/page-theme";
import type { AffiliatePlatformConfig } from "@/modules/utilities/types/page.types";

describe("nhận diện nền tảng trên card sản phẩm", () => {
  it.each(Object.entries(AFFILIATE_PLATFORM_BRANDS))(
    "%s dùng logo local dù trang cũ chưa khai nơi bán",
    (code, brand) => {
      expect(resolveAffiliatePlatformAppearance(code, { platforms: [] })).toMatchObject({
        color: brand.color,
        iconUrl: brand.iconUrl,
      });
    },
  );

  it("giữ màu và icon chủ trang đã đặt; không chấp nhận icon javascript", () => {
    const platform: AffiliatePlatformConfig = {
      id: "shop",
      code: "shopee",
      name: "Nơi bán",
      color: "#123456",
      iconUrl: "https://example.com/logo.png",
      urlPattern: "",
      sortOrder: 0,
      isVisible: true,
    };
    expect(resolveAffiliatePlatformAppearance("shopee", { platforms: [platform] })).toMatchObject({
      color: "#123456",
      iconUrl: "https://example.com/logo.png",
      foreground: "#ffffff",
    });
    expect(
      resolveAffiliatePlatformAppearance("shopee", {
        platforms: [{ ...platform, iconUrl: "javascript:alert(1)" }],
      }).iconUrl,
    ).toBe("/platforms/shopee.png");
  });

  it("nhận diện domain khi mã đổi tên, không gán logo cho domain giả", () => {
    const platform: AffiliatePlatformConfig = {
      id: "shop",
      code: "myshop",
      name: "Nơi bán",
      websiteUrl: "https://mall.shopee.vn",
      urlPattern: "",
      sortOrder: 0,
      isVisible: true,
    };
    expect(resolveAffiliatePlatformAppearance("myshop", { platforms: [platform] }).iconUrl).toBe(
      "/platforms/shopee.png",
    );
    expect(
      resolveAffiliatePlatformAppearance("myshop", {
        platforms: [{ ...platform, websiteUrl: "https://shopee.vn.evil.test" }],
      }).iconUrl,
    ).toBeUndefined();
    expect(resolveAffiliatePlatformAppearance("constructor", {}).color).toBeUndefined();
  });

  it("giữ nguyên màu sàn và chọn chữ có độ tương phản phù hợp", () => {
    expect(getContrastingTextColor("#EE4D2D")).toBe("#000000");
    expect(getContrastingTextColor("#111111")).toBe("#ffffff");
    expect(getContrastingTextColor("#0F146D")).toBe("#ffffff");
    expect(getContrastingTextColor("#FF9900")).toBe("#000000");
  });
});
