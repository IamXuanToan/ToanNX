import { z } from "zod";

import { REMINDER_PRIORITIES, REMINDER_RECURRENCES } from "../constants/defaults";

/** Bộ dịch lỗi ngày, mốc nhắc và trường bắt buộc của nhắc việc. */
type Translate = (
  key: "required" | "notifyMinutes" | "lunarDate" | "reminderDays" | "reminderDaysLimit",
) => string;

/** Tên trường form Nhắc việc cá nhân. */
export const REMINDER_FORM_FIELDS = [
  "title",
  "description",
  "dueDate",
  "calendarType",
  "lunarDay",
  "lunarMonth",
  "lunarYear",
  "dueTime",
  "notifyMinutesBefore",
  "reminderDaysBefore",
  "priority",
  "recurrence",
  "topicId",
] as const;

/**
 * Schema form Nhắc việc cá nhân.
 *
 * @param t - Hàm dịch `workspace.validation`.
 * @returns Zod schema.
 */
export function reminderSchema(t: Translate) {
  return z
    .object({
      title: z.string().trim().min(1, t("required")).max(200),
      description: z.string().max(2000),
      dueDate: z.string().min(1, t("required")),
      calendarType: z.enum(["SOLAR", "LUNAR"]),
      lunarDay: z.string(),
      lunarMonth: z.string(),
      lunarYear: z.string(),
      dueTime: z.string(),
      notifyMinutesBefore: z.string().trim(),
      reminderDaysBefore: z
        .array(
          z
            .string()
            .refine(
              (day) => /^\d+$/.test(day) && Number(day) >= 1 && Number(day) <= 365,
              t("reminderDays"),
            ),
        )
        .max(12, t("reminderDaysLimit")),
      priority: z.enum(REMINDER_PRIORITIES),
      recurrence: z.enum(REMINDER_RECURRENCES),
      topicId: z.string(),
    })
    .superRefine((value, ctx) => {
      if (value.calendarType === "LUNAR") {
        const fields: ["lunarDay" | "lunarMonth" | "lunarYear", number, number][] = [
          ["lunarDay", 1, 30],
        ];
        if (value.recurrence !== "MONTHLY") fields.push(["lunarMonth", 1, 12]);
        if (value.recurrence !== "MONTHLY" && value.recurrence !== "YEARLY") {
          fields.push(["lunarYear", 1900, 2100]);
        }
        for (const [field, min, max] of fields) {
          const raw = value[field];
          if (!/^\d+$/.test(raw) || Number(raw) < min || Number(raw) > max) {
            ctx.addIssue({
              code: "custom",
              path: [field],
              message: t(raw ? "lunarDate" : "required"),
            });
          }
        }
      }
      if (
        value.notifyMinutesBefore &&
        (!/^\d+$/.test(value.notifyMinutesBefore) || Number(value.notifyMinutesBefore) > 10080)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["notifyMinutesBefore"],
          message: t("notifyMinutes"),
        });
      }
    });
}

/** Nháp form nhắc việc: ngày/giờ dạng chuỗi, mốc nhắc là chip chuỗi. */
export type ReminderFormValues = z.infer<ReturnType<typeof reminderSchema>>;
