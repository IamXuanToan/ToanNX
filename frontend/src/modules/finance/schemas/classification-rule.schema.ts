import { z } from "zod";
import { SIGNED_INT32 } from "@/shares/constants/integer-limits";

/** Bộ dịch lỗi bắt buộc của editor quy tắc. */
type Translate = (key: "required" | "priorityRange") => string;

/**
 * Kiểm chuỗi ưu tiên đúng biên int32 trước khi đổi sang số để gửi API.
 *
 * @param t - Bộ dịch lỗi bắt buộc và giới hạn ưu tiên.
 * @returns Schema chuỗi số nguyên trong biên PostgreSQL integer.
 */
function prioritySchema(t: Translate) {
  return z
    .string()
    .regex(/^-?\d+$/, t("required"))
    .refine((value) => {
      const priority = Number(value);
      return (
        Number.isInteger(priority) && priority >= SIGNED_INT32.min && priority <= SIGNED_INT32.max
      );
    }, t("priorityRange"));
}

/** Tên trường form quy tắc có thể nhận lỗi từ BE. */
export const RULE_FORM_FIELDS = ["name", "platformId", "pattern", "priority"] as const;

/**
 * Kiểm trường của editor quy tắc độc lập; tính hợp lệ regex do backend kiểm.
 *
 * @param t - Bộ dịch finance.validation.
 * @returns Schema tên, nền tảng, pattern, ưu tiên và trạng thái.
 */
export function classificationRuleSchema(t: Translate) {
  return z.object({
    name: z.string().trim().min(1, t("required")).max(150),
    platformId: z.string().min(1, t("required")),
    pattern: z.string().trim().min(1, t("required")).max(500),
    priority: prioritySchema(t),
    isActive: z.boolean(),
  });
}

/**
 * Schema form quy tắc gắn trực tiếp theo nền tảng trong dialog phím tắt `+`.
 *
 * @param t - Hàm dịch `finance.validation`.
 * @returns Schema gọn không yêu cầu chọn lại nền tảng.
 */
export function platformRuleSchema(t: Translate) {
  return z.object({
    name: z.string().trim().min(1, t("required")).max(150),
    pattern: z.string().trim().min(1, t("required")).max(500),
    priority: prioritySchema(t),
    isActive: z.boolean(),
  });
}

/** Giá trị form quy tắc độc lập, có chọn nền tảng. */
export type ClassificationRuleFormValues = z.infer<ReturnType<typeof classificationRuleSchema>>;
/** Giá trị form quy tắc nhúng, nền tảng đến từ caller của popup. */
export type PlatformRuleFormValues = z.infer<ReturnType<typeof platformRuleSchema>>;
