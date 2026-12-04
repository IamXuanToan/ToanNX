import { z } from "zod";

import { BILLING_CYCLES, SUBSCRIPTION_CATEGORIES } from "../constants/defaults";

/** Bộ dịch lỗi validation gói, hỗ trợ tham số giới hạn số ký tự. */
type Translate = (
  key:
    | "required"
    | "positive"
    | "url"
    | "customDays"
    | "anchorDay"
    | "nonNegative"
    | "maxLength"
    | "subscriptionReminderDays",
  values?: { count: number },
) => string;

const POSITIVE_AMOUNT = /^(?!0+(\.0+)?$)\d+(\.\d+)?$/;
const HTTP_URL = z.url({ protocol: /^https?$/, hostname: z.regexes.domain });

/** Tên trường form Dịch vụ định kỳ. */
export const SUBSCRIPTION_FORM_FIELDS = [
  "paymentMethodRefId",
  "providerRefId",
  "categoryRefId",
  "name",
  "provider",
  "category",
  "billingCycle",
  "customCycleDays",
  "anchorDay",
  "amount",
  "currencyId",
  "exchangeRate",
  "renewDate",
  "autoRenew",
  "paymentMethod",
  "manageUrl",
  "reminderDaysBefore",
  "isActive",
  "notes",
] as const;

/**
 * Schema form Dịch vụ định kỳ.
 *
 * @param t - Hàm dịch `workspace.validation`.
 * @returns Zod schema.
 */
export function subscriptionSchema(t: Translate) {
  return z
    .object({
      paymentMethodRefId: z.string().optional(),
      providerRefId: z.string().optional(),
      categoryRefId: z.string().optional(),
      name: z
        .string()
        .trim()
        .min(1, t("required"))
        .max(200, t("maxLength", { count: 200 })),
      provider: z
        .string()
        .trim()
        .max(150, t("maxLength", { count: 150 })),
      category: z.enum(SUBSCRIPTION_CATEGORIES),
      billingCycle: z.enum(BILLING_CYCLES),
      customCycleDays: z.string().trim(),
      anchorDay: z.string().trim(),
      amount: z
        .string()
        .trim()
        .regex(/^\d{1,16}(\.\d{1,2})?$/, t("nonNegative")),
      currencyId: z.string().min(1, t("required")),
      exchangeRate: z.string().trim(),
      renewDate: z.string().min(1, t("required")),
      autoRenew: z.boolean(),
      paymentMethod: z
        .string()
        .trim()
        .max(150, t("maxLength", { count: 150 })),
      manageUrl: z
        .string()
        .trim()
        .max(2048, t("maxLength", { count: 2048 })),
      reminderDaysBefore: z.array(
        z
          .number()
          .int()
          .min(0, t("subscriptionReminderDays"))
          .max(365, t("subscriptionReminderDays")),
      ),
      isActive: z.boolean(),
      notes: z.string().max(2000, t("maxLength", { count: 2000 })),
    })
    .superRefine((value, ctx) => {
      if (value.exchangeRate && !POSITIVE_AMOUNT.test(value.exchangeRate)) {
        ctx.addIssue({ code: "custom", path: ["exchangeRate"], message: t("positive") });
      }
      if (value.manageUrl && !HTTP_URL.safeParse(value.manageUrl).success) {
        ctx.addIssue({ code: "custom", path: ["manageUrl"], message: t("url") });
      }
      if (value.billingCycle === "CUSTOM_DAYS") {
        const days = Number(value.customCycleDays);
        if (!/^\d+$/.test(value.customCycleDays) || days < 1 || days > 3650) {
          ctx.addIssue({ code: "custom", path: ["customCycleDays"], message: t("customDays") });
        }
      }
      if (
        value.anchorDay &&
        (!/^\d+$/.test(value.anchorDay) ||
          Number(value.anchorDay) < 1 ||
          Number(value.anchorDay) > 31)
      ) {
        ctx.addIssue({ code: "custom", path: ["anchorDay"], message: t("anchorDay") });
      }
    });
}

/** Nháp form gói: tiền/tỷ giá giữ chuỗi và FK tách khỏi snapshot. */
export type SubscriptionFormValues = z.infer<ReturnType<typeof subscriptionSchema>>;
