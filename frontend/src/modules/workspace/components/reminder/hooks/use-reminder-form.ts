"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import type { ChipItemParseResult } from "@/shares/components/common/hooks/use-chip-list-input";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";
import { formatIsoDate } from "@/shares/lib/date-time-input";

import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useSaveReminder } from "../../../hooks/use-save-reminder";
import { useCalendarConversion } from "../../../hooks/use-calendar-conversion";
import {
  REMINDER_FORM_FIELDS,
  reminderSchema,
  type ReminderFormValues,
} from "../../../schemas/reminder.schema";
import type { Reminder, ReminderInput } from "../../../types/reminder.types";

function sortDaysDesc(items: string[]): string[] {
  return [...items].sort((a, b) => Number(b) - Number(a));
}

function toFormValues(item: Reminder): ReminderFormValues {
  return {
    title: item.title,
    description: item.description,
    dueDate: item.dueDate,
    calendarType: item.calendarType ?? "SOLAR",
    lunarDay: String(item.lunarDay ?? ""),
    lunarMonth: String(item.lunarMonth ?? ""),
    lunarYear: String(item.lunarYear ?? ""),
    dueTime: item.dueTime ? item.dueTime.slice(0, 5) : "",
    notifyMinutesBefore: String(item.notifyMinutesBefore ?? 30),
    reminderDaysBefore: (item.reminderDaysBefore ?? []).map(String),
    priority: item.priority,
    recurrence: item.recurrence,
    topicId: item.topic?.id ?? "",
  };
}

/**
 * Form state Nhắc việc: dùng được cả trên trang Tạo/Chi tiết lẫn trong `FormDialog` trên Lịch.
 *
 * @param reminder - Nhắc việc đang sửa (trống khi tạo mới).
 * @param options - Ngày mặc định và callback sau khi lưu thành công trong dialog.
 * @returns State form Nhắc việc.
 */
export function useReminderForm(
  reminder?: Reminder,
  options: { defaultDueDate?: string; onSaved?: (item: Reminder) => void } = {},
) {
  const tValidation = useTranslations("workspace.validation");
  const router = useRouter();
  const save = useSaveReminder(reminder?.id);
  const errorMessage = useApiErrorMessage();
  const schema = useMemo(() => reminderSchema(tValidation), [tValidation]);

  const form = useForm<ReminderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      dueDate: options.defaultDueDate || formatIsoDate(new Date()),
      calendarType: "SOLAR",
      lunarDay: "",
      lunarMonth: "",
      lunarYear: String(new Date().getFullYear()),
      dueTime: "",
      notifyMinutesBefore: "30",
      reminderDaysBefore: [],
      priority: "MEDIUM",
      recurrence: "NONE",
      topicId: "",
    },
    values: reminder ? toFormValues(reminder) : undefined,
  });

  const [calendarType, lunarDay, lunarMonth, lunarYear, recurrence, dueDate] = useWatch({
    control: form.control,
    name: ["calendarType", "lunarDay", "lunarMonth", "lunarYear", "recurrence", "dueDate"],
  });
  const isMonthly = recurrence === "MONTHLY";
  const isYearly = recurrence === "YEARLY";
  const isLunarRecurring = isMonthly || isYearly;
  // Không giữ lựa chọn tháng nhuận trên form; khi sửa ngày cũ thì giữ đúng lần đã lưu.
  const preserveLeapMonth =
    !isLunarRecurring &&
    reminder?.lunarIsLeapMonth === true &&
    Number(lunarMonth) === reminder.lunarMonth &&
    Number(lunarYear) === reminder.lunarYear;
  const conversion = useCalendarConversion(
    {
      calendarType: "LUNAR",
      lunarDay: Number(lunarDay),
      lunarMonth: isMonthly ? undefined : Number(lunarMonth),
      lunarYear: isLunarRecurring ? undefined : Number(lunarYear),
      lunarIsLeapMonth: preserveLeapMonth,
      recurrence,
      dueDate: isLunarRecurring ? dueDate : undefined,
    },
    calendarType === "LUNAR" &&
      Boolean(lunarDay && (isMonthly || lunarMonth) && (isLunarRecurring || lunarYear)),
  );

  const onSubmit = form.handleSubmit(async (values) => {
    if (values.calendarType === "LUNAR" && (!conversion.data || conversion.isFetching)) {
      form.setError("lunarDay", {
        message: conversion.error ? errorMessage(conversion.error) : tValidation("required"),
      });
      return;
    }
    const input: ReminderInput = {
      title: values.title,
      description: values.description,
      dueDate: values.calendarType === "LUNAR" ? conversion.data!.dueDate : values.dueDate,
      calendarType: values.calendarType,
      lunarDay: values.calendarType === "LUNAR" ? Number(values.lunarDay) : null,
      lunarMonth: values.calendarType === "LUNAR" ? conversion.data!.lunarMonth : null,
      lunarYear: values.calendarType === "LUNAR" ? conversion.data!.lunarYear : null,
      lunarIsLeapMonth: values.calendarType === "LUNAR" && conversion.data!.lunarIsLeapMonth,
      dueTime: values.dueTime || null,
      notifyMinutesBefore: values.notifyMinutesBefore ? Number(values.notifyMinutesBefore) : 30,
      reminderDaysBefore: values.reminderDaysBefore
        .map((d) => Number(d))
        .filter((d) => Number.isInteger(d) && d >= 1 && d <= 365),
      priority: values.priority,
      recurrence: values.recurrence,
      topicId: values.topicId || null,
    };
    try {
      const saved = await save.mutateAsync(input);

      if (options.onSaved) {
        options.onSaved(saved);
      } else if (!reminder) {
        router.push(WORKSPACE_ROUTES.reminderDetail(saved.id));
      }
    } catch (error) {
      const fields = isApiError(error) ? error.fieldErrors() : {};
      const matched = REMINDER_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) form.setError(name, { message: fields[name] });
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  const parseReminderDay = (raw: string): ChipItemParseResult => {
    if (!/^\d+$/.test(raw)) {
      return { error: tValidation("reminderDays") };
    }
    const day = Number(raw);
    if (day < 1 || day > 365) {
      return { error: tValidation("reminderDays") };
    }
    return { value: String(day) };
  };

  return {
    form,
    onSubmit,
    isSubmitting: save.isPending,
    parseReminderDay,
    sortDaysDesc,
    isLunar: calendarType === "LUNAR",
    recurrence,
    isMonthly,
    isYearly,
    conversion,
  };
}
