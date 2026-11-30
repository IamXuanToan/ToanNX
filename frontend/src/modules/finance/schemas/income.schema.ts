import { z } from "zod";
import { parseDateTimeLocal } from "@/shares/lib/date-time-input";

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

/** @param t - Hàm dịch `finance.validation`. @returns Schema form giao dịch (nhập tay/sửa). */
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

export type IncomeFormValues = z.infer<ReturnType<typeof incomeSchema>>;
