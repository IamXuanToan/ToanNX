"use client";

import { useTranslations } from "next-intl";

import { CURRENCY_CODES } from "@/shares/constants/currency";
import { formatDisplayMoney } from "@/shares/lib/number-format";

import type { AffiliatePriceConfig } from "../../types/page.types";

/**
 * Giá gọn dùng chung cho mọi card, giữ giá 0/ngoại tệ và chỉ gạch giá gốc khi giảm thật.
 *
 * @param props - Cấu hình giá và showOriginalPrice mặc định false.
 * @param props.price - Cấu hình giá sản phẩm, gồm giá hiện tại và giá gốc khi có.
 * @param props.showOriginalPrice - Cờ hiển thị giá gốc bên cạnh giá hiện tại. Mặc định `false`.
 * @returns Khối giá đã định dạng hoặc null khi chế độ giá bị ẩn/xem tại nơi bán.
 */
export function AffiliateProductPrice({
  price,
  showOriginalPrice = false,
}: {
  price: AffiliatePriceConfig;
  showOriginalPrice?: boolean;
}) {
  const t = useTranslations("utilities.customPages.storefront");
  if (price.mode === "hidden" || price.mode === "view_at_store") return null;
  const currency = price.currency === CURRENCY_CODES.USD ? CURRENCY_CODES.USD : CURRENCY_CODES.VND;
  const discounted =
    price.amount != null && price.originalAmount != null && price.originalAmount > price.amount;
  return (
    <div
      data-page-price
      className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1 text-xs leading-4"
    >
      {price.mode === "fixed" && price.amount != null ? (
        <>
          <span
            className="text-primary text-sm leading-5 font-bold tabular-nums"
            data-page-current-price
          >
            {formatDisplayMoney(price.amount, { currency })}
          </span>
          {discounted && showOriginalPrice ? (
            <span
              data-page-original-price
              className="text-muted-foreground tabular-nums line-through"
            >
              {formatDisplayMoney(price.originalAmount!, { currency })}
            </span>
          ) : null}
        </>
      ) : (
        <span className="text-muted-foreground break-words">{price.priceNote || t("viewNow")}</span>
      )}
    </div>
  );
}
