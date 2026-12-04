"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDate,
  getDaysInMonth,
  isSameMonth,
  isWithinInterval,
  parseISO,
  setDate,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { CALENDAR_EVENT_TYPES } from "../../../constants/defaults";
import { useWorkspaceCalendar } from "../../../hooks/use-workspace-calendar";
import { useToggleReminderCompletion } from "../../../hooks/use-toggle-reminder-completion";
import type {
  CalendarEventType,
  WorkspaceCalendarEvent,
} from "../../../types/workspace-calendar.types";

/**
 * Chuẩn hóa tháng query.
 *
 * @param raw - yyyy-MM chưa tin cậy.
 * @returns Đầu tháng hợp lệ hoặc tháng hiện tại.
 */
function parseMonthOrToday(raw: string | null): Date {
  if (raw && /^\d{4}-\d{2}$/.test(raw)) {
    const parsed = parseISO(`${raw}-01`);
    if (!Number.isNaN(parsed.getTime())) return startOfMonth(parsed);
  }
  return startOfMonth(getSystemCalendarDate());
}

/**
 * Chuẩn hóa ngày query.
 *
 * @param raw - yyyy-MM-dd chưa tin cậy.
 * @returns Ngày tồn tại hoặc ngày hiện tại.
 */
function parseDateOrToday(raw: string | null): string {
  if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const parsed = parseISO(raw);
    if (!Number.isNaN(parsed.getTime()) && format(parsed, "yyyy-MM-dd") === raw) return raw;
  }
  return format(getSystemCalendarDate(), "yyyy-MM-dd");
}

/**
 * Lọc loại sự kiện query.
 *
 * @param raw - Mã loại phân tách dấu phẩy.
 * @returns Loại hợp lệ hoặc toàn bộ loại.
 */
function parseTypes(raw: string | null): CalendarEventType[] {
  if (!raw) return [...CALENDAR_EVENT_TYPES];
  const valid = raw
    .split(",")
    .filter((item): item is CalendarEventType =>
      (CALENDAR_EVENT_TYPES as readonly string[]).includes(item),
    );
  return valid.length > 0 ? [...new Set(valid)] : [...CALENDAR_EVENT_TYPES];
}

/**
 * Đưa số ngày đang chọn sang tháng đích, giới hạn theo ngày cuối tháng.
 *
 * @param selected - Ngày hợp lệ dạng yyyy-MM-dd.
 * @param month - Đầu tháng cần hiển thị.
 * @returns Ngày thuộc tháng đích, không tràn sang tháng tiếp theo.
 */
function dateInMonth(selected: string, month: Date): string {
  return format(
    setDate(month, Math.min(getDate(parseISO(selected)), getDaysInMonth(month))),
    "yyyy-MM-dd",
  );
}

/**
 * State Lịch tổng hợp sáu loại sự kiện trên Dashboard Portal:
 * đồng bộ `?month=yyyy-MM&date=yyyy-MM-dd&types=...` qua `window.history.replaceState`
 * để F5 giữ nguyên tháng, ngày chọn và bộ lọc.
 *
 * @param enabled - Quyền `workspace.calendar.read`.
 * @returns Tháng đang xem, danh sách ô ngày, sự kiện theo ngày, bộ lọc loại & modal tạo nhanh nhắc việc.
 */
export function usePortalCalendar(enabled = true) {
  const completion = useToggleReminderCompletion();
  const searchParams = useSearchParams();

  const [monthDate, setMonthDate] = useState<Date>(() =>
    parseMonthOrToday(searchParams?.get("month") ?? null),
  );
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const selected = parseDateOrToday(searchParams?.get("date") ?? null);
    // Ô tháng liền kề vẫn hợp lệ khi người dùng đã bấm trong lưới rồi tải lại trang.
    const visible = isWithinInterval(parseISO(selected), {
      start: startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 }),
      end: endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 }),
    });
    return visible ? selected : dateInMonth(selected, monthDate);
  });
  const [selectedTypes, setSelectedTypes] = useState<CalendarEventType[]>(() =>
    parseTypes(searchParams?.get("types") ?? null),
  );
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  /**
   * Lưu bộ chọn lịch vào URL để tải lại giữ nguyên trạng thái và các query khác.
   *
   * @param nextMonth - Tháng cần hiển thị.
   * @param nextSelectedDate - Ngày đang chọn dạng yyyy-MM-dd.
   * @param nextTypes - Loại sự kiện đang bật, có ít nhất một loại.
   */
  const syncUrl = useCallback(
    (nextMonth: Date, nextSelectedDate: string, nextTypes: CalendarEventType[]) => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      url.searchParams.set("month", format(nextMonth, "yyyy-MM"));
      url.searchParams.set("date", nextSelectedDate);
      if (nextTypes.length === CALENDAR_EVENT_TYPES.length) {
        url.searchParams.delete("types");
      } else {
        url.searchParams.set("types", nextTypes.join(","));
      }
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    },
    [],
  );

  const gridStart = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const fromDate = format(gridStart, "yyyy-MM-dd");
  const toDate = format(gridEnd, "yyyy-MM-dd");

  const query = useWorkspaceCalendar(
    {
      fromDate,
      toDate,
      types: selectedTypes.length === CALENDAR_EVENT_TYPES.length ? undefined : selectedTypes,
    },
    { enabled },
  );

  const events = query.data?.events ?? [];
  const eventsByDate = new Map<string, WorkspaceCalendarEvent[]>();
  for (const ev of events) {
    const list = eventsByDate.get(ev.date) ?? [];
    list.push(ev);
    eventsByDate.set(ev.date, list);
  }

  return {
    monthDate,
    selectedDate,
    selectedTypes,
    days,
    eventsByDate,
    selectedDayEvents: eventsByDate.get(selectedDate) ?? [],
    query,
    quickAddOpen,
    setQuickAddOpen,
    isUpdatingReminder: completion.isPending,
    /**
     * Kiểm ngày thuộc tháng đang xem.
     *
     * @param d - Ngày của ô lịch.
     * @returns True nếu cùng tháng.
     */
    isCurrentMonth: (d: Date) => isSameMonth(d, monthDate),
    /** Lùi tháng, chuyển ngày chọn vào tháng đích và lưu cả hai vào URL. */
    prevMonth: () => {
      const next = subMonths(monthDate, 1);
      const nextDate = dateInMonth(selectedDate, next);
      setMonthDate(next);
      setSelectedDate(nextDate);
      syncUrl(next, nextDate, selectedTypes);
    },
    /** Tiến tháng, chuyển ngày chọn vào tháng đích và lưu cả hai vào URL. */
    nextMonth: () => {
      const next = addMonths(monthDate, 1);
      const nextDate = dateInMonth(selectedDate, next);
      setMonthDate(next);
      setSelectedDate(nextDate);
      syncUrl(next, nextDate, selectedTypes);
    },
    /** Chọn hôm nay, chuyển về tháng hiện tại và đồng bộ URL. */
    goToday: () => {
      const today = getSystemCalendarDate();
      const todayMonth = startOfMonth(today);
      const todayStr = format(today, "yyyy-MM-dd");
      setMonthDate(todayMonth);
      setSelectedDate(todayStr);
      syncUrl(todayMonth, todayStr, selectedTypes);
    },
    /**
     * Chọn ngày trong lưới.
     *
     * @param dateStr - Ngày hợp lệ dạng yyyy-MM-dd do ô lịch cung cấp.
     */
    selectDate: (dateStr: string) => {
      setSelectedDate(dateStr);
      syncUrl(monthDate, dateStr, selectedTypes);
    },
    /**
     * Bật/tắt một loại, giữ ít nhất một loại.
     *
     * @param type - Loại sự kiện của chip vừa bấm.
     */
    toggleType: (type: CalendarEventType) => {
      const exists = selectedTypes.includes(type);
      const next = exists
        ? selectedTypes.length > 1
          ? selectedTypes.filter((t) => t !== type)
          : selectedTypes
        : [...selectedTypes, type];
      setSelectedTypes(next);
      syncUrl(monthDate, selectedDate, next);
    },
    /**
     * Gửi mutation đổi trạng thái, lỗi được mutation chung thông báo.
     *
     * @param sourceId - ID nhắc việc được phép cập nhật.
     * @param currentCompleted - Trạng thái đang hiển thị để đảo lại.
     */
    toggleReminderDone: (sourceId: string, currentCompleted: boolean) => {
      completion.mutate({ id: sourceId, currentCompleted });
    },
  };
}
