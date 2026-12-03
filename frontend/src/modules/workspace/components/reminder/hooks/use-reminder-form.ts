"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, type FormEvent } from "react";
import { useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import type { ChipItemParseResult } from "@/shares/components/common/hooks/use-chip-list-input";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { useRecordForm } from "@/shares/hooks/use-record-form";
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

/**
 * Sắp mốc ngày giảm dần mà không đổi mảng của form.
 *
 * @param items - Các số ngày dạng chuỗi đã được schema kiểm.
 * @returns Bản sao sắp từ mốc xa tới mốc gần hạn.
 */
function sortDaysDesc(items: string[]): string[] {
  return [...items].sort((a, b) => Number(b) - Number(a));
}

/**
 * Đổi snapshot nhắc việc sang chuỗi nhập và UUID chủ đề.
 *
 * @param item - Bản ghi đã tải, gồm ngày âm nếu có.
 * @returns Giá trị form; giờ rút về HH:mm và field ngày âm trống khi thiếu.
 */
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
 * @param options.defaultDueDate - Ngày đến hạn được điền sẵn khi tạo nhắc việc.
 * @param options.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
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
  const fieldErrors = useApiFieldErrors();
  const runAction = useActionLock();
  const schema = useMemo(() => reminderSchema(tValidation), [tValidation]);

  const form = useRecordForm<ReminderFormValues>({
    recordId: reminder?.id,
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      dueDate: options.defaultDueDate || formatIsoDate(getSystemCalendarDate()),
      calendarType: "SOLAR",
      lunarDay: "",
      lunarMonth: "",
      lunarYear: String(getSystemCalendarDate().getFullYear()),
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
      if (reminder) form.reset(toFormValues(saved), { keepDirtyValues: false, keepDirty: false });

      if (options.onSaved) {
        options.onSaved(saved);
      } else if (!reminder) {
        router.push(WORKSPACE_ROUTES.reminderDetail(saved.id));
      }
    } catch (error) {
      const fields = fieldErrors(error);
      const matched = REMINDER_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) form.setError(name, { message: fields[name] });
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  /**
   * Kiểm và chuẩn hóa mốc nhắc trước hạn trong khoảng 1–365 ngày.
   *
   * @param raw - Chuỗi vừa nhập ở chip mốc ngày.
   * @returns Mốc số nguyên đã chuẩn hóa hoặc lỗi đúng locale, không tự ghi vào form.
   */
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
    /**
     * Chặn HTML/lan form rồi khóa một lượt validate/lưu/callback.
     *
     * @param event - Sự kiện submit tùy chọn.
     * @returns Promise xử lý một lượt lưu, bỏ lần gọi trùng.
     */
    onSubmit: (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      event?.stopPropagation();
      return runAction(() => onSubmit(event));
    },
    isSubmitting: save.isPending || form.formState.isSubmitting,
    parseReminderDay,
    sortDaysDesc,
    isLunar: calendarType === "LUNAR",
    recurrence,
    isMonthly,
    isYearly,
    conversion,
  };
}
