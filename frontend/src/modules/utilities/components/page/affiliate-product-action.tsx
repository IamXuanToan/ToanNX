"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Button } from "@/shares/components/ui/button";
import { toSafeHttpUrl } from "@/shares/lib/safe-url";

import { resolvePageAffiliatePlatforms } from "../../constants/affiliate-platforms";
import { getAffiliateButtonLabel } from "../../lib/affiliate-button-label";
import { getAffiliateItemKind } from "../../lib/affiliate-item-display";
import { resolveAffiliatePlatformAppearance } from "../../lib/affiliate-platform-appearance";
import type { AffiliateContentConfig, AffiliateItem } from "../../types/page.types";
import { ArrowUpRight } from "lucide-react";

/**
 * Nút theo màu sàn, không lặp logo; nhãn mặc định thống nhất với gợi ý trong form.
 *
 * @param props - Sản phẩm, cấu hình nơi bán và className tùy chọn của nút mở liên kết.
 * @param props.item - Bản ghi hoặc lựa chọn đang được xử lý.
 * @param props.config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Nút liên kết an toàn; nút bị khóa khi URL không hợp lệ.
 */
export function AffiliateProductAction({
  item,
  config,
  className,
}: {
  item: AffiliateItem;
  config: Partial<AffiliateContentConfig>;
  className?: string;
}) {
  const quick = useTranslations("utilities.customPages.quickAdd");
  const platform = resolveAffiliatePlatformAppearance(item.platform, config);
  const label =
    item.buttonConfig?.label?.trim() ||
    getAffiliateButtonLabel(
      getAffiliateItemKind(item),
      item.platform,
      resolvePageAffiliatePlatforms(config),
      quick,
    );
  const url = toSafeHttpUrl(item.destinationUrl, { allowRelative: false });
  const content = (
    <>
      <span className="min-w-0 truncate">{label}</span>
      <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
    </>
  );
  const classes = cn(
    "h-10 min-w-0 max-w-full gap-1.5 px-2.5 text-xs font-medium transition-[filter] hover:brightness-95",
    className,
  );
  const style = platform.color
    ? { backgroundColor: platform.color, color: platform.foreground }
    : undefined;
  return (
    <AppTooltip content={label}>
      {url ? (
        <Button asChild className={classes} style={style}>
          <Link
            href={url as never}
            target={item.buttonConfig?.openInNewTab === false ? "_self" : "_blank"}
            rel="noopener noreferrer nofollow"
            aria-label={`${label}: ${item.title}`}
            data-page-buy
          >
            {content}
          </Link>
        </Button>
      ) : (
        <Button
          type="button"
          disabled
          className={classes}
          style={style}
          aria-label={`${label}: ${item.title}`}
          data-page-buy
        >
          {content}
        </Button>
      )}
    </AppTooltip>
  );
}
