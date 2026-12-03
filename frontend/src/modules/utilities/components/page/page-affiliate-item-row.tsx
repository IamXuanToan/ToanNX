"use client";

import { ExternalLink, Package, Pencil, Trash2 } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { DEFAULT_CURRENCY } from "@/shares/constants/currency";
import { formatDisplayMoney } from "@/shares/lib/number-format";
import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";

import { getAffiliateItemKind } from "../../lib/affiliate-item-display";
import { AffiliatePlatformBadge } from "./affiliate-platform-badge";
import type { AffiliateItem, AffiliatePlatformConfig } from "../../types/page.types";

/**
 * Một hàng hiển thị thông tin tóm tắt sản phẩm Affiliate trong form quản trị.
 *
 * @param props - Dữ liệu sản phẩm, hàm xóa và trạng thái vô hiệu hóa.
 * @param props.item - Bản ghi hoặc lựa chọn đang được xử lý.
 * @param props.categoryName - Tên danh mục dùng trong phần hiển thị hoặc chỉnh sửa.
 * @param props.platforms - Các nền tảng cần biểu diễn hoặc dùng làm lựa chọn. Mặc định `[]`.
 * @param props.showPrice - Cờ hiển thị giá sản phẩm. Mặc định `true`.
 * @param props.onRemove - Callback cho tương tác `onRemove`, do component cha cung cấp.
 * @param props.onEdit - Callback mở chế độ sửa bản ghi đã chọn.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Hàng sản phẩm.
 */
export function PageAffiliateItemRow({
  item,
  categoryName,
  platforms = [],
  showPrice = true,
  onRemove,
  onEdit,
  disabled = false,
}: {
  item: AffiliateItem;
  categoryName?: string;
  platforms?: AffiliatePlatformConfig[];
  showPrice?: boolean;
  onRemove: (id: string) => void;
  onEdit?: (item: AffiliateItem) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.itemsEditor");
  const kinds = useTranslations("utilities.customPages.quickAdd.kinds");
  const kind = getAffiliateItemKind(item);
  const showItemPrice =
    kind === "product" &&
    showPrice &&
    !["hidden", "view_at_store"].includes(item.priceConfig?.mode);
  /**
   * Định dạng số tiền theo tiền tệ và locale hiện tại.
   *
   * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
   * @returns Chuỗi số tiền đã định dạng theo locale và cấu hình tiền tệ của phần hiển thị.
   */
  const money = (value: number) =>
    formatDisplayMoney(value, { currency: item.priceConfig?.currency ?? DEFAULT_CURRENCY });
  const displayPrice =
    showItemPrice && item.priceConfig?.amount != null ? money(item.priceConfig.amount) : undefined;
  const image = toSafeImageSrc(item.imageUrl);

  return (
    <div className="group border-border bg-card hover:border-primary/40 flex items-center justify-between gap-3.5 rounded-xl border p-3 shadow-2xs transition-all hover:shadow-xs">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {/* Thumbnail sản phẩm */}
        <div className="border-border bg-muted/60 relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
          {image ? (
            <Image
              src={image}
              alt={item.title}
              fill
              unoptimized
              className="object-cover"
              sizes="56px"
            />
          ) : (
            <Package className="text-muted-foreground size-6" />
          )}
        </div>

        {/* Nội dung chi tiết */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <AppTooltip content={item.title}>
              <h4 className="text-foreground truncate text-sm font-semibold">{item.title}</h4>
            </AppTooltip>
            <Badge variant="secondary">{kinds(kind)}</Badge>
            {item.platform && item.platform !== "custom" ? (
              <AffiliatePlatformBadge code={item.platform} config={{ platforms }} />
            ) : null}
            {item.badge ? (
              <span
                className="inline-flex h-5 items-center rounded-md px-1.5 text-[10px] font-bold shadow-2xs"
                style={{
                  backgroundColor: item.badge.bgColor || "#DC2626",
                  color: item.badge.textColor || "#FFFFFF",
                }}
              >
                {item.badge.text}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {displayPrice ? (
              <span className="text-destructive font-bold">{displayPrice}</span>
            ) : null}
            {showItemPrice && item.priceConfig?.originalAmount != null ? (
              <span className="text-muted-foreground text-[11px] line-through">
                {money(item.priceConfig.originalAmount)}
              </span>
            ) : null}
            {categoryName ? (
              <span className="bg-muted text-muted-foreground rounded-md px-1.5 py-0.5 text-[10px]">
                {categoryName}
              </span>
            ) : null}
          </div>

          <div className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
            {toSafeHttpUrl(item.destinationUrl, { allowRelative: false }) ? (
              <Link
                href={toSafeHttpUrl(item.destinationUrl, { allowRelative: false }) as never}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:text-primary inline-flex min-w-0 items-center gap-1 hover:underline"
              >
                <ExternalLink className="size-3" />
                <span className="min-w-0 truncate">{item.destinationUrl}</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1">
                <ExternalLink className="size-3" />
                <span className="min-w-0 truncate">{item.destinationUrl}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {onEdit ? (
          <AppTooltip content={t("editItem")}>
            <span className="inline-flex">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                disabled={disabled}
                onClick={() => {
                  if (!disabled) onEdit(item);
                }}
                className="text-muted-foreground hover:bg-muted hover:text-foreground size-10 rounded-lg transition-colors"
                aria-label={t("editItem")}
              >
                <Pencil className="size-3.5" />
              </Button>
            </span>
          </AppTooltip>
        ) : null}
        <AppTooltip content={t("deleteItem")}>
          <span className="inline-flex">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={disabled}
              onClick={() => {
                if (!disabled) onRemove(item.id);
              }}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive size-10 rounded-lg transition-colors"
              aria-label={t("deleteItem")}
            >
              <Trash2 className="size-4" />
            </Button>
          </span>
        </AppTooltip>
      </div>
    </div>
  );
}
