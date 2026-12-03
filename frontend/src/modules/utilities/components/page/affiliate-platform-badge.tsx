"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "cn";
import { AppTooltip } from "@/shares/components/common/app-tooltip";

import {
  getAffiliatePlatformName,
  resolvePageAffiliatePlatforms,
} from "../../constants/affiliate-platforms";
import type { AffiliateContentConfig } from "../../types/page.types";
import { resolveAffiliatePlatformAppearance } from "../../lib/affiliate-platform-appearance";
import { AffiliatePlatformIcon } from "./affiliate-platform-icon";
import { PRODUCT_BADGE_EFFECT_CLASSES } from "../../constants/product-badge-effects";
import { resolveProductBadgeEffect } from "../../lib/product-badge-effect";
import type { ProductBadgeEffect } from "../../types/page.types";

/**
 * Nhận diện nơi bán: badge cho biên tập hoặc dòng logo/tên nhẹ trong thông tin sản phẩm.
 *
 * @param props - Mã/config nơi bán, className, iconOnly mặc định false, variant mặc định badge và effect mặc định none.
 * @param props.code - Mã định danh cần tra cứu hoặc đối chiếu.
 * @param props.config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.iconOnly - Cờ chỉ hiển thị biểu tượng cho thao tác. Mặc định `false`.
 * @param props.variant - Biến thể giao diện trong tập giá trị mà primitive hoặc component hỗ trợ. Mặc định `"badge"`.
 * @param props.effect - Hiệu ứng hiển thị được chọn cho nhãn hoặc nội dung. Mặc định `"none"`.
 * @returns Nhãn nơi bán với logo, tên và tooltip khi chỉ hiển thị icon.
 */
export function AffiliatePlatformBadge({
  code,
  config,
  className,
  iconOnly = false,
  variant = "badge",
  effect = "none",
}: {
  code: string;
  config: Partial<AffiliateContentConfig>;
  className?: string;
  iconOnly?: boolean;
  variant?: "badge" | "caption";
  effect?: ProductBadgeEffect;
}) {
  const t = useTranslations("utilities.customPages.quickAdd");
  const { color } = resolveAffiliatePlatformAppearance(code, config);
  const name = getAffiliatePlatformName(
    code,
    resolvePageAffiliatePlatforms(config),
    t("platformCustom"),
  );
  return (
    <AppTooltip content={name} disabled={!iconOnly}>
      <span
        data-page-platform-badge
        role={iconOnly ? "img" : undefined}
        aria-label={iconOnly ? name : undefined}
        style={
          {
            backgroundColor:
              variant === "badge" && color
                ? `color-mix(in srgb, ${color} 5%, var(--card))`
                : undefined,
            "--product-badge-bg": "var(--card)",
          } as CSSProperties
        }
        className={cn(
          "product-badge relative inline-flex max-w-full items-center gap-1 overflow-hidden",
          PRODUCT_BADGE_EFFECT_CLASSES[resolveProductBadgeEffect(effect)],
          variant === "caption"
            ? "text-muted-foreground h-4 text-[10px] leading-3 font-medium"
            : "bg-card/95 text-foreground border-border/60 h-5 rounded-md border px-1.5 text-xs leading-3.5 font-medium",
          iconOnly && "px-0.5",
          className,
        )}
      >
        <AffiliatePlatformIcon code={code} config={config} className="size-3" />
        {!iconOnly ? <span className="truncate">{name}</span> : null}
      </span>
    </AppTooltip>
  );
}
