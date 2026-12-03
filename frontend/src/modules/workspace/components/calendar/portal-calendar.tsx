"use client";

import { format, isToday, parseISO } from "date-fns";
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Circle, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { PORTAL_ROUTES } from "@/modules/portal/constants/routes";
import { FormDialog } from "@/shares/components/common/form-dialog";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { StatusBadge, type StatusTone } from "@/shares/components/common/status-badge";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { DEFAULT_CURRENCY } from "@/shares/constants/currency";
import { getDateFnsLocale } from "@/shares/lib/date-fns-locale";
import { formatDisplayMoney } from "@/shares/lib/number-format";
import { cn } from "cn";

import { CALENDAR_EVENT_TYPES } from "../../constants/defaults";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import type {
  CalendarEventType,
  WorkspaceCalendarEvent,
} from "../../types/workspace-calendar.types";
import { ReminderForm } from "../reminder/reminder-form";
import { usePortalCalendar } from "./hooks/use-portal-calendar";

/**
 * Lấy route đã khai theo nguồn sự kiện.
 *
 * @param ev - Sự kiện từ API.
 * @returns Route chi tiết được i18n xử lý.
 */
function resolveEventHref(ev: WorkspaceCalendarEvent) {
  switch (ev.type) {
    case "subscription":
      return WORKSPACE_ROUTES.subscriptionDetail(ev.sourceId);
    case "reminder":
      return WORKSPACE_ROUTES.reminderDetail(ev.sourceId);
    case "asset_warranty":
      return WORKSPACE_ROUTES.assetDetail(ev.sourceId);
    case "warranty_claim":
      return WORKSPACE_ROUTES.warrantyClaimDetail(ev.sourceId);
    case "income":
      return PORTAL_ROUTES.financeIncomeDetail(ev.sourceId);
    case "donation":
      return PORTAL_ROUTES.donations;
  }
}

const EVENT_TONE: Record<CalendarEventType, StatusTone> = {
  subscription: "warning",
  reminder: "info",
  asset_warranty: "neutral",
  warranty_claim: "success",
  income: "success",
  donation: "info",
};

const DOT_CLASS: Record<CalendarEventType, string> = {
  subscription: "bg-warning",
  reminder: "bg-primary",
  asset_warranty: "bg-muted-foreground",
  warranty_claim: "bg-muted-foreground",
  income: "bg-success",
  donation: "bg-success",
};

const CELL_PILL_CLASS: Record<CalendarEventType, string> = {
  subscription: "bg-warning/10 text-warning",
  reminder: "bg-muted text-foreground",
  asset_warranty: "bg-muted text-muted-foreground",
  warranty_claim: "bg-muted text-muted-foreground",
  income: "bg-success/10 text-success",
  donation: "bg-success/10 text-success",
};

/**
 * Rút gọn tiền để vừa ô ngày; danh sách chi tiết giữ giá trị đầy đủ.
 *
 * @param amountRaw - Số tiền VNĐ dạng chuỗi từ API.
 * @param millionSuffix - Hậu tố triệu đã dịch theo locale.
 * @returns Nhãn ngắn, hoặc rỗng khi số tiền không dương/hợp lệ.
 */
function formatCompactMoney(amountRaw: string, millionSuffix: string): string {
  const num = Number(amountRaw);
  if (!Number.isFinite(num) || num <= 0) return "";
  if (num >= 1_000_000) {
    const m = (num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1);
    return `${m}${millionSuffix}`;
  }
  if (num >= 1_000) {
    return `${Math.round(num / 1_000)}k`;
  }
  return `${Math.round(num)}₫`;
}

/**
 * Chọn nhãn cho ô lịch theo loại sự kiện.
 *
 * @param ev - Sự kiện của ô ngày.
 * @param millionSuffix - Hậu tố triệu đã dịch.
 * @param donationLabel - Tên nguồn đóng góp đã dịch theo locale.
 * @returns Tiền vào rút gọn hoặc tiêu đề sự kiện.
 */
function formatCellEventLabel(
  ev: WorkspaceCalendarEvent,
  millionSuffix: string,
  donationLabel: string,
): string {
  if (ev.type === "income") {
    const shortMoney = ev.amountVnd ? formatCompactMoney(ev.amountVnd, millionSuffix) : "";
    return shortMoney ? `+${shortMoney}` : ev.title;
  }
  if (ev.type === "donation") {
    const shortMoney = ev.amountVnd ? formatCompactMoney(ev.amountVnd, millionSuffix) : "";
    return shortMoney ? `${donationLabel} +${shortMoney}` : ev.title;
  }
  return ev.title;
}

const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

/**
 * Lịch tổng hợp sáu loại sự kiện (gia hạn, nhắc việc, bảo hành, phiếu sửa, thu nhập, donate):
 * hỗ trợ lọc chip đa nguồn, xem sự kiện ngày chọn, đánh dấu xong Reminder trực tiếp và mở `FormDialog`
 * tạo nhanh Nhắc việc với form đầy đủ.
 *
 * @param props - Quyền đọc lịch, quyền tạo/cập nhật nhắc việc.
 * @param props.canReadCalendar - Có quyền đọc lịch; false không tải API và không dựng lịch, mặc định true. Mặc định `true`.
 * @param props.canCreateReminder - Cho tạo nhắc việc nhanh với form đầy đủ; mặc định false. Mặc định `false`.
 * @param props.canUpdateReminder - Cho đổi trạng thái nhắc việc tại dòng; mặc định false. Mặc định `false`.
 * @returns Khối Lịch tổng hợp.
 */
export function PortalCalendar({
  canReadCalendar = true,
  canCreateReminder = false,
  canUpdateReminder = false,
}: {
  /** Có quyền đọc lịch; false không tải API và không dựng lịch, mặc định true. */
  canReadCalendar?: boolean;
  /** Cho tạo nhắc việc nhanh với form đầy đủ; mặc định false. */
  canCreateReminder?: boolean;
  /** Cho đổi trạng thái nhắc việc tại dòng; mặc định false. */
  canUpdateReminder?: boolean;
}) {
  const t = useTranslations("workspace.calendar");
  const locale = useLocale();
  const dateFnsLocale = getDateFnsLocale(locale);
  const state = usePortalCalendar(canReadCalendar);

  if (!canReadCalendar) return null;

  const selectedDateLabel = format(parseISO(state.selectedDate), "dd/MM/yyyy");
  const monthTitle = format(state.monthDate, "MMMM yyyy", { locale: dateFnsLocale });

  return (
    <Card aria-busy={state.query.isFetching}>
      <CardHeader className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="text-primary size-5" aria-hidden />
              {t("title")}
            </CardTitle>
            <p className="text-muted-foreground text-sm">{t("subtitle")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t("prevMonth")}
              onClick={state.prevMonth}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-36 text-center text-sm font-semibold capitalize">
              {monthTitle}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t("nextMonth")}
              onClick={state.nextMonth}
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={state.goToday}>
              {t("today")}
            </Button>
            {canCreateReminder ? (
              <Button type="button" size="sm" onClick={() => state.setQuickAddOpen(true)}>
                <Plus />
                {t("quickAddReminder")}
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CALENDAR_EVENT_TYPES.map((type) => {
            const active = state.selectedTypes.includes(type);
            return (
              <Button
                key={type}
                type="button"
                size="sm"
                variant={active ? "secondary" : "outline"}
                onClick={() => state.toggleType(type)}
                className="gap-1.5 text-xs"
                aria-pressed={active}
              >
                <span className={cn("size-2 rounded-full", DOT_CLASS[type])} aria-hidden />
                {t(`types.${type}`)}
              </Button>
            );
          })}
        </div>
      </CardHeader>

      {state.query.isError ? (
        <CardContent>
          <QueryErrorState error={state.query.error} onRetry={() => void state.query.refetch()} />
        </CardContent>
      ) : (
        <CardContent className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <div className="grid grid-cols-7 gap-1 pb-2 text-center text-xs font-medium">
              {WEEKDAY_KEYS.map((day) => (
                <div key={day} className="text-muted-foreground py-1">
                  {t(`weekdays.${day}`)}
                </div>
              ))}
            </div>

            {state.query.isPending ? (
              <Skeleton className="h-72 w-full rounded-xl" />
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {state.days.map((day) => {
                  const dateStr = format(day, "yyyy-MM-dd");
                  const dayEvents = state.eventsByDate.get(dateStr) ?? [];
                  const selected = state.selectedDate === dateStr;
                  const inMonth = state.isCurrentMonth(day);
                  const today = isToday(day);
                  return (
                    <Button
                      key={dateStr}
                      type="button"
                      variant="ghost"
                      aria-label={dateStr}
                      aria-pressed={selected}
                      onClick={() => state.selectDate(dateStr)}
                      className={cn(
                        "flex min-h-14 flex-col items-stretch justify-between rounded-lg border p-1 text-left font-normal sm:min-h-22 sm:p-1.5",
                        !inMonth && "text-muted-foreground/50 bg-muted/20",
                        today && "border-primary/60",
                        selected &&
                          "bg-primary/10 border-primary text-foreground hover:bg-primary/15",
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn("text-xs tabular-nums", today && "text-primary font-bold")}
                        >
                          {format(day, "d")}
                        </span>
                        {dayEvents.length > 0 ? (
                          <div className="flex items-center gap-0.5">
                            {dayEvents.slice(0, 3).map((ev) => (
                              <span
                                key={ev.id}
                                className={cn("size-1.5 rounded-full", DOT_CLASS[ev.type])}
                              />
                            ))}
                          </div>
                        ) : null}
                      </div>
                      {dayEvents.length > 0 ? (
                        <div className="mt-1 space-y-0.5 overflow-hidden">
                          {dayEvents.slice(0, 2).map((ev) => (
                            <div
                              key={ev.id}
                              className={cn(
                                "truncate rounded px-1 py-0.5 text-[10px] leading-tight font-medium",
                                CELL_PILL_CLASS[ev.type],
                                ev.isCompleted &&
                                  ev.type === "reminder" &&
                                  "line-through opacity-60",
                              )}
                            >
                              {formatCellEventLabel(ev, t("millionSuffix"), t("types.donation"))}
                            </div>
                          ))}
                          {dayEvents.length > 2 ? (
                            <span className="text-muted-foreground block px-0.5 text-[10px] font-medium">
                              +{dayEvents.length - 2}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-xl border p-4">
            <h3 className="text-sm font-semibold">
              {t("selectedDay", { date: selectedDateLabel })}
            </h3>
            {state.query.isPending ? (
              <Skeleton className="h-24 w-full" />
            ) : state.selectedDayEvents.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-sm">{t("noEvents")}</p>
            ) : (
              <ul className="space-y-2.5">
                {state.selectedDayEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="bg-muted/30 flex items-start justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusBadge tone={EVENT_TONE[ev.type]}>
                          {t(`types.${ev.type}`)}
                        </StatusBadge>
                        {ev.time ? (
                          <span className="text-muted-foreground text-xs tabular-nums">
                            {ev.time}
                          </span>
                        ) : null}
                      </div>
                      <p
                        className={cn(
                          "font-medium break-words",
                          ev.type === "reminder" &&
                            ev.isCompleted &&
                            "text-muted-foreground line-through",
                        )}
                      >
                        {ev.title}
                      </p>
                      {ev.subtitle ? (
                        <p className="text-muted-foreground text-xs">{ev.subtitle}</p>
                      ) : null}
                      {ev.amountVnd ? (
                        <p className="text-xs font-semibold tabular-nums">
                          {formatDisplayMoney(ev.amountVnd, { currency: DEFAULT_CURRENCY })}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {ev.type === "reminder" && canUpdateReminder ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={state.isUpdatingReminder}
                          aria-busy={state.isUpdatingReminder}
                          aria-label={ev.isCompleted ? t("reopen") : t("markDone")}
                          onClick={() => state.toggleReminderDone(ev.sourceId, ev.isCompleted)}
                        >
                          {ev.isCompleted ? (
                            <CheckCircle2 className="text-success size-4" />
                          ) : (
                            <Circle className="text-muted-foreground size-4" />
                          )}
                        </Button>
                      ) : null}
                      <Button asChild variant="ghost" size="sm" className="px-2 text-xs">
                        <Link href={resolveEventHref(ev) as never}>{t("viewDetail")}</Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      )}

      {canCreateReminder ? (
        <FormDialog
          open={state.quickAddOpen}
          onOpenChange={state.setQuickAddOpen}
          title={t("quickAddTitle", { date: selectedDateLabel })}
        >
          <ReminderForm
            defaultDueDate={state.selectedDate}
            onSaved={() => state.setQuickAddOpen(false)}
            onCancel={() => state.setQuickAddOpen(false)}
          />
        </FormDialog>
      ) : null}
    </Card>
  );
}
