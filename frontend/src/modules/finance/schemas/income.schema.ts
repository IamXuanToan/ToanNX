import { z } from "zod";
import { parseDateTimeLocal } from "@/shares/lib/date-time-input";

/** Bộ dịch lỗi trường bắt buộc và giá trị số của khoản thu. */
type Translate = (key: "required" | "positive") => string;

/** Tên trường form giao dịch có thể nhận lỗi từ BE. */
export const INCOME_FORM_FIELDS = [
  "receivedAt",
  "platformId",
  "currencyId",
  "originalAmount",
  "exchangeRate",
  "content",
  "note",
  "taxRate",
  "taxAmount",
  "rateSource",
  "isTaxManual",
  "taxWithheld",
] as const;

const NUMBER = /^\d+(\.\d+)?$/;

/**
 * Kiểm nháp khoản thu, chỉ bắt tỷ giá/thuế đang được dùng trong phép tính.
 *
 * @param t - Hàm dịch `finance.validation`.
 * @param options - UUID tiền gốc và cờ cho phép bỏ số gốc của giao dịch ngân hàng; mặc định bắt số gốc.
 * @param options.baseCurrencyId - Khóa chính tiền tệ gốc để phân biệt khoản ngoại tệ cần tỷ giá.
 * @param options.amountOptional - Cờ cho phép để trống số tiền trong các luồng cần bổ sung hoặc xem lại.
 * @returns Schema giữ tiền dạng chuỗi và kiểm thời điểm nhận/nghiệp vụ theo các lựa chọn.
 */
export function incomeSchema(
  t: Translate,
  options: { baseCurrencyId?: string; amountOptional?: boolean } = {},
) {
  return z
    .object({
      receivedAt: z
        .string()
        .min(1, t("required"))
        .refine((value) => Boolean(parseDateTimeLocal(value)), t("required")),
      platformId: z.string(),
      currencyId: z.string().min(1, t("required")),
      originalAmount: z
        .string()
        .refine(
          (value) =>
            (options.amountOptional && value === "") || (NUMBER.test(value) && Number(value) > 0),
          t("positive"),
        ),
      rateSource: z.enum(["API", "MANUAL"]),
      exchangeRate: z.string(),
      content: z.string().max(1000),
      note: z.string().max(2000),
      isTaxManual: z.boolean(),
      taxWithheld: z.boolean(),
      taxRate: z.string(),
      taxAmount: z.string(),
    })
    .superRefine((value, ctx) => {
      if (
        !options.amountOptional &&
        value.currencyId !== options.baseCurrencyId &&
        value.rateSource === "MANUAL" &&
        (!NUMBER.test(value.exchangeRate) || Number(value.exchangeRate) <= 0)
      ) {
        ctx.addIssue({ code: "custom", path: ["exchangeRate"], message: t("positive") });
      }
      if (
        value.isTaxManual &&
        value.taxWithheld &&
        (!NUMBER.test(value.taxRate) || Number(value.taxRate) > 99.99)
      ) {
        ctx.addIssue({ code: "custom", path: ["taxRate"], message: t("positive") });
      }
      if (
        value.isTaxManual &&
        value.taxWithheld &&
        value.taxAmount &&
        !/^\d+$/.test(value.taxAmount)
      ) {
        ctx.addIssue({ code: "custom", path: ["taxAmount"], message: t("positive") });
      }
    });
}

/** Nháp khoản thu từ schema, tiền và tỷ giá giữ dạng chuỗi. */
export type IncomeFormValues = z.infer<ReturnType<typeof incomeSchema>>;
