import { z } from "zod";

/**
 * Các giá trị hợp lệ của tỷ giá: `required`, `positive`.
 */
type Translate = (key: "required" | "positive") => string;

/**
 * Dựng schema tỷ giá với các thông báo kiểm tra đã dịch.
 *
 * @param t - Hàm dịch `system.exchangeRates.validation`.
 * @returns Schema form tỷ giá nhập tay.
 */
export function exchangeRateSchema(t: Translate) {
  return z.object({
    currencyId: z.string().min(1, t("required")),
    rateDate: z.string().min(1, t("required")),
    rate: z.string().regex(/^\d+(\.\d+)?$/, t("positive")),
    note: z.string().max(500),
  });
}

/**
 * Cấu trúc dữ liệu `ExchangeRateFormValues` dùng cho tỷ giá theo các trường được khai báo.
 */
export type ExchangeRateFormValues = z.infer<ReturnType<typeof exchangeRateSchema>>;
