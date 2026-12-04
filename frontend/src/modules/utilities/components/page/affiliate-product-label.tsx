"use client";

import type { CSSProperties } from "react";
import { cn } from "cn";

import { PRODUCT_BADGE_EFFECT_CLASSES } from "../../constants/product-badge-effects";
import { resolveProductBadgeEffect } from "../../lib/product-badge-effect";
import type { ProductBadgeEffect } from "../../types/page.types";

/**
 * Nhãn nhỏ duy nhất bên phải ảnh; hiệu ứng nhẹ có giới hạn và tôn trọng giảm chuyển động.
 *
 * @param props - Nội dung nhãn, màu nền/chữ và class tùy chọn; effect mặc định none.
 * @param props.text - Nội dung văn bản cần xử lý.
 * @param props.bgColor - Mã màu nền dùng cho bề mặt hiện tại.
 * @param props.textColor - Màu chữ cần áp dụng.
 * @param props.effect - Hiệu ứng hiển thị được chọn cho nhãn hoặc nội dung. Mặc định `"none"`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Nhãn nhỏ trên ảnh với hiệu ứng CSS được cho phép.
 */
export function AffiliateProductLabel({
  text,
  bgColor,
  textColor,
  effect = "none",
  className,
}: {
  text: string;
  bgColor?: string;
  textColor?: string;
  effect?: ProductBadgeEffect;
  className?: string;
}) {
  return (
    <span
      data-page-product-label
      className={cn(
        "product-badge text-primary-foreground bg-primary relative inline-flex h-4 max-w-full items-center overflow-hidden rounded-sm px-1 text-[10px] leading-3 font-medium",
        PRODUCT_BADGE_EFFECT_CLASSES[resolveProductBadgeEffect(effect)],
        className,
      )}
      style={
        {
          backgroundColor: bgColor || undefined,
          color: textColor || undefined,
          "--product-badge-bg": bgColor || "var(--primary)",
        } as CSSProperties
      }
    >
      <span className="relative z-10 min-w-0 truncate">{text}</span>
    </span>
  );
}
