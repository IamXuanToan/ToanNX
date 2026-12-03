"use client";

import { ShoppingBag } from "lucide-react";
import Image from "next/image";
import { cn } from "cn";

import { resolveAffiliatePlatformAppearance } from "../../lib/affiliate-platform-appearance";
import type { AffiliateContentConfig } from "../../types/page.types";
import { DestinationFavicon } from "../short-link/destination-favicon";
import { useAffiliatePlatformIcon } from "./hooks/use-affiliate-platform-icon";

/**
 * Logo sàn có sẵn được phục vụ local; website riêng giữ favicon dự phòng hiện có.
 *
 * @param props - Mã code, config nơi bán để phân giải icon và className tùy chọn.
 * @param props.code - Mã định danh cần tra cứu hoặc đối chiếu.
 * @param props.config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Ảnh icon đã chọn hoặc phần dự phòng khi không còn ảnh hợp lệ.
 */
export function AffiliatePlatformIcon({
  code,
  config,
  className,
}: {
  code: string;
  config: Partial<AffiliateContentConfig>;
  className?: string;
}) {
  const platform = resolveAffiliatePlatformAppearance(code, config);
  const { icon, onIconError } = useAffiliatePlatformIcon(
    platform.iconUrl,
    platform.fallbackIconUrl,
  );
  if (icon)
    return (
      <Image
        src={icon}
        alt=""
        width={20}
        height={20}
        unoptimized
        onError={onIconError}
        className={cn("size-4 shrink-0 rounded-sm object-contain", className)}
      />
    );
  if (platform.website)
    return (
      <DestinationFavicon
        domain={new URL(platform.website).hostname}
        size={20}
        className={cn("size-4 sm:size-4", className)}
      />
    );
  return <ShoppingBag aria-hidden="true" className={cn("size-4 shrink-0", className)} />;
}
