import { z } from "zod";

/**
 * Các giá trị hợp lệ của tiền tệ: `required`, `code`.
 */
type Translate = (key: "required" | "code") => string;

/**
 * Dựng schema tiền tệ với các thông báo kiểm tra đã dịch.
 *
 * @param t - Hàm dịch `system.currencies.validation`.
 * @returns Schema form tiền tệ.
 */
export function currencySchema(t: Translate) {
  return z.object({
    code: z
      .string()
      .trim()
      .regex(/^[A-Z]{3}$/, t("code")),
    name: z.string().trim().min(1, t("required")).max(100),
    symbol: z.string().trim().min(1, t("required")).max(10),
    decimalPlaces: z.string().regex(/^[0-4]$/, t("required")),
    isActive: z.boolean(),
    position: z.string().regex(/^\d+$/, t("required")),
  });
}

/**
 * Cấu trúc dữ liệu `CurrencyFormValues` dùng cho tiền tệ theo các trường được khai báo.
 */
export type CurrencyFormValues = z.infer<ReturnType<typeof currencySchema>>;
