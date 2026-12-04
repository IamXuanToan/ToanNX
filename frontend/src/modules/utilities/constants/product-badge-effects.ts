import type { ProductBadgeEffect } from "../types/page.types";

/** Hiệu ứng dùng chung cho trang, từng nhãn và xem trước trong form. */
export const PRODUCT_BADGE_EFFECTS = [
  "none",
  "pulse",
  "wiggle",
  "color_cycle",
  "blink",
  "shine",
] as const;
/**
 * Hiệu ứng mặc định khi nhãn chưa có cấu hình riêng hoặc cấu hình kế thừa.
 */
export const DEFAULT_PRODUCT_BADGE_EFFECT: ProductBadgeEffect = "pulse";
/**
 * Ánh xạ hiệu ứng hợp lệ sang class CSS của nhãn sản phẩm và nơi bán.
 */
export const PRODUCT_BADGE_EFFECT_CLASSES: Record<ProductBadgeEffect, string> = {
  none: "",
  pulse: "product-badge-effect-pulse",
  wiggle: "product-badge-effect-wiggle",
  color_cycle: "product-badge-effect-color_cycle",
  blink: "product-badge-effect-blink",
  shine: "product-badge-effect-shine",
};
