"use client";

import Image from "next/image";

import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";

import { resolvePageAffiliatePlatforms } from "../../constants/affiliate-platforms";
import type { AffiliateContentConfig } from "../../types/page.types";
import { DestinationFavicon } from "../short-link/destination-favicon";

/** Nhãn nơi bán dùng màu và ảnh do chủ trang cấu hình. */
export function AffiliatePlatformBadge({
  code,
  config,
}: {
  code: string;
  config: Partial<AffiliateContentConfig>;
}) {
  const platform = resolvePageAffiliatePlatforms(config).find((entry) => entry.code === code);
  const color = /^#[\da-f]{6}$/i.test(platform?.color ?? "") ? platform?.color : undefined;
  const website = toSafeHttpUrl(platform?.websiteUrl, { allowRelative: false });
  const icon = toSafeImageSrc(platform?.iconUrl);
  return (
    <span
      className="bg-muted text-muted-foreground border-border inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold"
      style={
        color
          ? {
              color,
              borderColor: color,
              backgroundColor: `color-mix(in srgb, ${color} 10%, var(--background))`,
            }
          : undefined
      }
    >
      {icon ? (
        <Image
          src={icon}
          alt=""
          width={14}
          height={14}
          unoptimized
          className="size-3.5 object-contain"
        />
      ) : website ? (
        <DestinationFavicon
          domain={new URL(website).hostname}
          size={14}
          className="size-3.5 sm:size-3.5"
        />
      ) : null}
      <span className="truncate">{platform?.name || code}</span>
    </span>
  );
}
