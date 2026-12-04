"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { toSafeImageSrc } from "@/shares/lib/safe-url";

import { DEFAULT_PRODUCT_BADGE_EFFECT } from "../../constants/product-badge-effects";
import { resolveProductBadgeEffect } from "../../lib/product-badge-effect";
import type {
  AffiliateContentConfig,
  AffiliateItem,
  ProductBadgeEffect,
} from "../../types/page.types";
import { AffiliatePlatformBadge } from "./affiliate-platform-badge";
import { AffiliateProductAction } from "./affiliate-product-action";
import { AffiliateProductLabel } from "./affiliate-product-label";
import { AffiliateProductPrice } from "./affiliate-product-price";

/**
 * Ảnh chỉ giữ nhãn nhỏ; nền tảng nằm trong thông tin, không tranh chỗ trên ảnh.
 *
 * @param props - Sản phẩm/config, layout, cờ hiển thị ảnh/giá/nhãn, hiệu ứng và class của thẻ/nút; giá gốc mặc định ẩn.
 * @param props.item - Bản ghi hoặc lựa chọn đang được xử lý.
 * @param props.config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param props.layout - Dữ liệu bố cục trang được cung cấp cho phần hiển thị.
 * @param props.showImage - Cờ hiển thị ảnh minh họa hoặc ảnh sản phẩm.
 * @param props.showPrice - Cờ hiển thị giá sản phẩm.
 * @param props.showPlatformBadge - Cờ hiển thị nhãn nền tảng bán hàng.
 * @param props.showDiscountBadge - Cờ hiển thị nhãn giảm giá khi có dữ liệu.
 * @param props.showOriginalPrice - Cờ hiển thị giá gốc bên cạnh giá hiện tại. Mặc định `false`.
 * @param props.badgeEffect - Hiệu ứng của nhãn sản phẩm. Mặc định `DEFAULT_PRODUCT_BADGE_EFFECT`.
 * @param props.platformBadgeEffect - Hiệu ứng của nhãn nền tảng bán hàng. Mặc định `"shine"`.
 * @param props.imageAspectRatio - Tỷ lệ khung ảnh được chọn trong các giá trị hỗ trợ. Mặc định `"1:1"`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.buttonClassName - Các class bổ sung cho phần `button` của giao diện.
 * @returns Thẻ sản phẩm theo layout, dùng chung thông tin và nút mua.
 */
export function AffiliateProductCard({
  item,
  config,
  layout,
  showImage,
  showPrice,
  showPlatformBadge,
  showDiscountBadge,
  showOriginalPrice = false,
  badgeEffect = DEFAULT_PRODUCT_BADGE_EFFECT,
  platformBadgeEffect = "shine",
  imageAspectRatio = "1:1",
  className,
  buttonClassName,
}: {
  item: AffiliateItem;
  config: Partial<AffiliateContentConfig>;
  layout: string;
  showImage: boolean;
  showPrice: boolean;
  showPlatformBadge: boolean;
  showDiscountBadge: boolean;
  showOriginalPrice?: boolean;
  badgeEffect?: ProductBadgeEffect;
  platformBadgeEffect?: ProductBadgeEffect;
  imageAspectRatio?: "1:1" | "4:3" | "16:9" | "4:5";
  className?: string;
  buttonClassName?: string;
}) {
  const t = useTranslations("utilities.customPages.storefront");
  const row = layout === "list" || layout === "links";
  const image = showImage ? toSafeImageSrc(item.imageUrl) : null;
  const discount =
    showPrice &&
    showDiscountBadge &&
    item.priceConfig?.mode === "fixed" &&
    item.priceConfig.amount != null &&
    item.priceConfig.originalAmount &&
    item.priceConfig.originalAmount > item.priceConfig.amount
      ? Math.round((1 - item.priceConfig.amount / item.priceConfig.originalAmount) * 100)
      : 0;
  const customLabel = item.badge?.text?.trim();
  const label =
    customLabel || (discount > 0 ? `−${discount}%` : item.isFeatured ? t("featured") : "");
  const effect = item.badge?.effect ? resolveProductBadgeEffect(item.badge.effect) : badgeEffect;
  const badges = label ? (
    <div
      data-page-product-badges
      className={cn(
        "pointer-events-none flex min-w-0 justify-end",
        image ? "absolute inset-x-1.5 top-1.5 z-10" : "mb-1",
      )}
    >
      {label ? (
        <AffiliateProductLabel
          text={label}
          bgColor={customLabel ? item.badge?.bgColor : undefined}
          textColor={customLabel ? item.badge?.textColor : undefined}
          effect={effect}
          className="max-w-full min-w-0"
        />
      ) : null}
    </div>
  ) : null;
  return (
    <article
      data-page-product
      data-page-product-layout={layout}
      className={cn(
        "group relative min-w-0 overflow-hidden",
        row ? "flex items-start gap-3 p-2.5" : "flex flex-col p-2",
        className,
      )}
    >
      {image ? (
        <div
          data-page-product-media
          className={cn(
            "bg-muted/20 relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl",
            layout === "links" ? "p-0" : "p-0.5",
            row
              ? layout === "links"
                ? "size-20"
                : "size-24"
              : cn(
                  "max-h-64 w-full",
                  {
                    "1:1": "aspect-square",
                    "4:3": "aspect-[4/3]",
                    "16:9": "aspect-video",
                    "4:5": "aspect-[4/5]",
                  }[imageAspectRatio],
                ),
          )}
        >
          <Image
            src={image}
            alt={item.title}
            width={480}
            height={480}
            unoptimized
            sizes={row ? (layout === "links" ? "80px" : "96px") : "(max-width: 640px) 45vw, 280px"}
            className="h-auto max-h-full w-auto max-w-full rounded-lg object-contain"
          />
          {badges}
        </div>
      ) : null}
      <div className={cn("flex min-w-0 flex-1 flex-col", row ? "gap-1.5" : "gap-1 pt-1.5")}>
        {!image ? badges : null}
        <div
          data-page-product-details
          className={cn("flex min-w-0 flex-col", row ? "gap-1" : "gap-0.5")}
        >
          {showPlatformBadge ? (
            <AffiliatePlatformBadge
              code={item.platform}
              config={config}
              variant="caption"
              effect={platformBadgeEffect}
              className="self-start"
            />
          ) : null}
          <h3
            className={cn(
              "text-foreground line-clamp-2 min-w-0 font-medium break-words",
              row ? "text-sm leading-5" : "min-h-8 text-xs leading-4",
            )}
          >
            {item.title}
          </h3>
          {showPrice ? (
            <AffiliateProductPrice price={item.priceConfig} showOriginalPrice={showOriginalPrice} />
          ) : null}
        </div>
        <AffiliateProductAction
          item={item}
          config={config}
          className={cn("mt-auto", row ? "w-fit self-start" : "w-full", buttonClassName)}
        />
      </div>
    </article>
  );
}
