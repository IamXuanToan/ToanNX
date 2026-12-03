"use client";

import { ArrowUpRight, Globe, Store } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Link } from "@/i18n/navigation";
import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";

import { getAffiliateItemKind } from "../../lib/affiliate-item-display";
import type { AffiliateItem } from "../../types/page.types";

/**
 * Thẻ website/cửa hàng: ảnh giới thiệu, nội dung và liên kết truy cập theo cấu hình của trang.
 *
 * @param props - Dữ liệu và callback của component, gồm `item`, `className`, `compact`, `showImage`.
 * @param props.item - Bản ghi hoặc lựa chọn đang được xử lý.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.compact - Cờ dùng bố cục thu gọn của component.
 * @param props.showImage - Cờ hiển thị ảnh minh họa hoặc ảnh sản phẩm.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export function AffiliateLinkCard({
  item,
  className,
  compact,
  showImage,
}: {
  item: AffiliateItem;
  className: string;
  compact: boolean;
  showImage: boolean;
}) {
  const t = useTranslations("utilities.customPages.storefront");
  const kind = getAffiliateItemKind(item);
  const Icon = kind === "shop" ? Store : Globe;
  const url = toSafeHttpUrl(item.destinationUrl, { allowRelative: false });
  const image = toSafeImageSrc(item.imageUrl);
  const content = (
    <>
      {showImage && image ? (
        <div
          className={cn(
            "bg-muted relative shrink-0 overflow-hidden",
            compact ? "m-3 size-20 rounded-lg" : "aspect-video w-full",
          )}
        >
          <Image
            src={image}
            alt={item.title}
            fill
            unoptimized
            sizes={compact ? "80px" : "(max-width: 640px) 90vw, 400px"}
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        {item.badge?.text ? (
          <span
            className="w-fit max-w-full truncate rounded-md px-2 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: item.badge.bgColor || "#DC2626",
              color: item.badge.textColor || "#FFFFFF",
            }}
          >
            {item.badge.text}
          </span>
        ) : null}
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <Icon className="size-4" aria-hidden />
          {t(kind === "shop" ? "kindShop" : "kindWebsite")}
        </span>
        <h3 className="text-foreground line-clamp-2 text-sm font-semibold text-pretty">
          {item.title}
        </h3>
        {item.description ? (
          <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed">
            {item.description}
          </p>
        ) : null}
        {url ? (
          <span className="text-muted-foreground truncate text-xs">{new URL(url).hostname}</span>
        ) : null}
        <span className="mt-auto flex min-h-10 items-center justify-between gap-2 pt-2 text-sm font-medium">
          <span className="line-clamp-2 min-w-0">
            {item.buttonConfig.label?.trim() || t(kind === "shop" ? "visitShop" : "visitWebsite")}
          </span>
          <ArrowUpRight className="size-4 shrink-0" aria-hidden />
        </span>
      </div>
    </>
  );
  const classes = cn(
    "group relative min-w-0 overflow-hidden",
    compact ? "flex items-start" : "flex flex-col",
    className,
  );
  return url ? (
    <Link
      href={url as never}
      target={item.buttonConfig.openInNewTab === false ? "_self" : "_blank"}
      rel="noopener noreferrer nofollow"
      className={classes}
      data-page-product
      data-page-item-kind={kind}
    >
      {content}
    </Link>
  ) : (
    <div className={classes} aria-disabled="true" data-page-product data-page-item-kind={kind}>
      {content}
    </div>
  );
}
