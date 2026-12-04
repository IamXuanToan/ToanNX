import {
  DEFAULT_PRODUCT_BADGE_EFFECT,
  PRODUCT_BADGE_EFFECTS,
} from "../constants/product-badge-effects";
import type { ProductBadgeEffect } from "../types/page.types";

/**
 * Chỉ cho phép hiệu ứng trong bộ class; kế thừa cấu hình nhấn mạnh cũ khi chưa có lựa chọn mới.
 *
 * @param value - Giá trị hiệu ứng nhận từ cấu hình, có thể chưa đúng kiểu hoặc ngoài danh mục.
 * @param legacy - Hiệu ứng nhấn mạnh cũ, chỉ dùng khi chưa có hiệu ứng mới hợp lệ.
 * @returns Hiệu ứng được hỗ trợ sau khi áp cấu hình mới, legacy hoặc mặc định.
 */
export function resolveProductBadgeEffect(value: unknown, legacy?: unknown): ProductBadgeEffect {
  if (typeof value === "string" && (PRODUCT_BADGE_EFFECTS as readonly string[]).includes(value))
    return value as ProductBadgeEffect;
  if (legacy === "wiggle") return "wiggle";
  if (legacy === "pulse_ring") return "pulse";
  if (legacy === "shimmer") return "shine";
  if (legacy === "none") return "none";
  return DEFAULT_PRODUCT_BADGE_EFFECT;
}
