import { describe, expect, it } from "vitest";
import { resolveProductBadgeEffect } from "../../src/modules/utilities/lib/product-badge-effect";
import { PRODUCT_BADGE_EFFECTS } from "../../src/modules/utilities/constants/product-badge-effects";

describe("Hiệu ứng nhãn sản phẩm", () => {
  it.each(PRODUCT_BADGE_EFFECTS)("giữ lựa chọn hợp lệ %s", (effect) => {
    expect(resolveProductBadgeEffect(effect, "wiggle")).toBe(effect);
  });
  it("giữ tương thích lựa chọn cũ, không nhận class tùy ý", () => {
    expect(resolveProductBadgeEffect(undefined, "shimmer")).toBe("shine");
    expect(resolveProductBadgeEffect(undefined, "none")).toBe("none");
    expect(resolveProductBadgeEffect("animation: evil")).toBe("pulse");
    expect(resolveProductBadgeEffect({ effect: "wiggle" })).toBe("pulse");
  });
});
