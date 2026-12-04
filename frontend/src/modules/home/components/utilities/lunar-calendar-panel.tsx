"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Moon,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shares/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shares/components/ui/select";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";
import { formatExplicitDate, parseDateValue } from "@/shares/lib/date-time-format";

import type { HolidayCategory } from "../../lib/vn-lunar-calendar";
import { useLunarCalendar } from "./hooks/use-lunar-calendar";

const MAX_ACTION_CHIPS = 8;

const HOLIDAY_CATEGORY_BADGE_CLASS: Record<HolidayCategory, string> = {
  public_holiday: "border-rose-500/40 bg-rose-500/15 text-[11px] text-rose-700 dark:text-rose-300",
  traditional_festival:
    "border-amber-500/40 bg-amber-500/15 text-[11px] text-amber-700 dark:text-amber-300",
  commemorative_day:
    "border-emerald-500/40 bg-emerald-500/15 text-[11px] text-emerald-700 dark:text-emerald-300",
  international_day: "border-sky-500/40 bg-sky-500/15 text-[11px] text-sky-700 dark:text-sky-300",
  regional_festival:
    "border-violet-500/40 bg-violet-500/15 text-[11px] text-violet-700 dark:text-violet-300",
};

const HOLIDAY_PILL_CLASS: Record<HolidayCategory, string> = {
  public_holiday: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  traditional_festival: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  commemorative_day: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  international_day: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  regional_festival: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
};

const HOLIDAY_DOT_CLASS: Record<HolidayCategory, string> = {
  public_holiday: "bg-rose-500",
  traditional_festival: "bg-amber-500",
  commemorative_day: "bg-emerald-500",
  international_day: "bg-sky-500",
  regional_festival: "bg-violet-500",
};

const GLASS_CARD_CLASS =
  "rounded-2xl border-white/50 bg-white/45 shadow-lg shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-black/40 dark:shadow-black/20";

const GLASS_SUB_CLASS =
  "rounded-xl border border-white/50 bg-white/45 dark:border-white/10 dark:bg-white/[0.08]";

const WEEKDAY_LABELS_VI = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"] as const;
const MONTH_OPTIONS = Array.from({ length: 12 }, (_, idx) => idx + 1);
const YEAR_OPTIONS = Array.from({ length: 51 }, (_, idx) => 2000 + idx);

/**
 * Xác định màu badge đánh giá ngày tốt/xấu từ API LIUGEMS (`muc`).
 *
 * @param muc - Mức đánh giá từ API (`GOOD`, `NORMAL`, `BAD`...).
 * @returns Class màu Tailwind tương ứng.
 */
function getRatingBadgeClass(muc?: string): string {
  const upper = (muc || "").toUpperCase();
  if (upper.includes("GOOD") || upper.includes("HOANG") || upper.includes("TOT")) {
    return "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
  }
  if (upper.includes("BAD") || upper.includes("HAC") || upper.includes("XAU")) {
    return "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300";
  }
  return "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300";
}

/**
 * Giao diện Lịch Âm Dương Việt Nam (`100vh`, thẻ kính mờ đồng bộ Home):
 * - Đồng bộ ngày chọn lên URL `?date=YYYY-MM-DD`.
 * - Cột trái: Dương/Âm, Rằm/Mùng 1/Ngày lễ, Hoàng đạo/Hắc đạo, Can Chi, Ngũ hành, Tuổi hợp/kỵ, Giờ Hoàng Đạo, Việc nên làm/tránh.
 * - Cột phải: Chọn nhanh Tháng/Năm, lưới tháng 42 ô đánh dấu Ngày Tết/Nghỉ lễ, Ngày Rằm/Mùng 1 và Kỷ niệm VN.
 *
 * @returns Panel Lịch Âm Dương.
 */
export function LunarCalendarPanel() {
  const locale = useLocale();
  const tUtil = useTranslations("common.home.utilities");
  const [expandedActionGroup, setExpandedActionGroup] = useState<"do" | "avoid" | null>(null);
  const {
    todayIso,
    viewYear,
    viewMonth,
    selectedIso,
    selectedCell,
    cells,
    dayDetail,
    isLoadingDetail,
    setMonthYear,
    goPrevMonth,
    goNextMonth,
    goToday,
    selectDate,
  } = useLunarCalendar();

  const selectedDateObj = parseDateValue(`${selectedIso}T12:00:00+07:00`);
  const selectedWeekday = selectedDateObj
    ? new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: DEFAULT_TIMEZONE }).format(
        selectedDateObj,
      )
    : "";

  const starStatusLabel = dayDetail?.hoang_dao
    ? `Hoàng đạo · ${dayDetail.hoang_dao}`
    : dayDetail?.hac_dao
      ? `Hắc đạo · ${dayDetail.hac_dao}`
      : null;

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{tUtil("lunarTitle")}</h1>
          <p className="text-foreground/75 text-xs font-medium">{tUtil("lunarSubtitle")}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={goToday}
          className="h-9 rounded-full border-white/50 bg-white/45 backdrop-blur-md dark:border-white/10 dark:bg-black/30"
        >
          <CalendarDays className="mr-1.5 size-3.5" />
          {tUtil("lunarTodayBtn")}
        </Button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[430px_1fr]">
        {/* Cột trái: Chi tiết ngày đang chọn */}
        <Card className={`${GLASS_CARD_CLASS} flex min-h-0 flex-col`}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 pt-3 pb-1.5">
            <div>
              <CardTitle className="text-sm font-bold capitalize">
                {selectedWeekday} · {formatExplicitDate(selectedIso)}
              </CardTitle>
              {starStatusLabel ? (
                <p className="text-foreground/65 text-[11px] font-medium">{starStatusLabel}</p>
              ) : null}
            </div>
            {dayDetail?.danh_gia ? (
              <Badge variant="outline" className={getRatingBadgeClass(dayDetail.muc)}>
                {dayDetail.danh_gia}
              </Badge>
            ) : null}
          </CardHeader>

          <CardContent className="flex min-h-0 flex-1 flex-col gap-1.5 px-4 pb-3">
            {/* Dương / Âm lịch */}
            <div
              className={`${GLASS_SUB_CLASS} grid grid-cols-2 divide-x divide-white/40 px-3 py-2 dark:divide-white/10`}
            >
              <div className="pr-3">
                <div className="text-foreground/60 text-[10px] font-semibold tracking-wide uppercase">
                  Dương lịch
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl leading-none font-black">
                    {selectedCell.solarDay}
                  </span>
                  <span className="text-foreground/70 font-mono text-xs font-medium">
                    /{String(selectedCell.solarMonth).padStart(2, "0")}/{selectedCell.solarYear}
                  </span>
                </div>
              </div>
              <div className="pl-3 text-right">
                <div className="text-foreground/60 text-[10px] font-semibold tracking-wide uppercase">
                  Âm lịch
                </div>
                <div className="text-primary mt-0.5 font-mono text-2xl leading-none font-extrabold">
                  {selectedCell.lunarDay}/{selectedCell.lunarMonth}
                  {selectedCell.lunarIsLeap ? " (N)" : ""}
                </div>
                <div className="text-foreground/75 mt-1 text-[11px] font-medium">
                  {dayDetail?.can_chi?.nam
                    ? `${tUtil("lunarCanChiYear")} ${dayDetail.can_chi.nam}`
                    : `${tUtil("lunarYearPrefix")} ${selectedCell.lunarYear}`}
                </div>
              </div>
            </div>

            {/* Badge Rằm, Mùng 1, Ngày lễ Việt Nam */}
            {selectedCell.isRam ||
            selectedCell.isMung1 ||
            selectedCell.holidays.length > 0 ||
            selectedCell.isOfficialHoliday ? (
              <div className="flex flex-wrap gap-1.5">
                {selectedCell.isRam ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/15 text-[11px] text-amber-700 dark:text-amber-300"
                  >
                    <Moon className="mr-1 size-3" />
                    {tUtil("lunarRamBadge")}
                  </Badge>
                ) : null}
                {selectedCell.isMung1 ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/15 text-[11px] text-amber-700 dark:text-amber-300"
                  >
                    <Sparkles className="mr-1 size-3" />
                    {tUtil("lunarMung1Badge")}
                  </Badge>
                ) : null}
                {selectedCell.holidayItems.map((h) => (
                  <Badge
                    key={`${h.category}-${h.name}`}
                    variant="outline"
                    className={HOLIDAY_CATEGORY_BADGE_CLASS[h.category]}
                  >
                    <Star className="mr-1 size-3" />
                    {h.name}
                  </Badge>
                ))}
              </div>
            ) : null}

            {/* Chi tiết API LIUGEMS */}
            {isLoadingDetail ? (
              <Skeleton className="h-44 rounded-xl" />
            ) : dayDetail ? (
              <>
                <div
                  className={`${GLASS_SUB_CLASS} grid grid-cols-2 gap-x-3 gap-y-1.5 p-2 text-xs`}
                >
                  <div>
                    <div className="text-foreground/60 text-[10px]">{tUtil("lunarCanChiDay")}</div>
                    <div className="font-semibold">{dayDetail.can_chi.ngay}</div>
                  </div>
                  <div>
                    <div className="text-foreground/60 text-[10px]">
                      {tUtil("lunarCanChiMonth")}
                    </div>
                    <div className="font-semibold">{dayDetail.can_chi.thang}</div>
                  </div>
                  <div>
                    <div className="text-foreground/60 text-[10px]">Ngũ hành</div>
                    <div className="font-semibold">{dayDetail.nap_am}</div>
                  </div>
                  <div>
                    <div className="text-foreground/60 text-[10px]">Trực · Sao 28</div>
                    <div className="font-semibold">
                      {dayDetail.truc} · {dayDetail.sao_28}
                    </div>
                  </div>
                </div>

                <div
                  className={`${GLASS_SUB_CLASS} grid grid-cols-2 divide-x divide-white/40 p-2 text-[11px] dark:divide-white/10`}
                >
                  <div className="space-y-1 pr-2.5">
                    <div className="flex items-center gap-1 font-semibold">
                      <Compass className="text-primary size-3" />
                      <span>{tUtil("lunarDirections")}</span>
                    </div>
                    <div className="text-foreground/80 flex justify-between gap-1">
                      <span className="text-foreground/60">Hỷ:</span>
                      <span className="font-medium">{dayDetail.huong.hy}</span>
                    </div>
                    <div className="text-foreground/80 flex justify-between gap-1">
                      <span className="text-foreground/60">Tài:</span>
                      <span className="font-medium">{dayDetail.huong.tai}</span>
                    </div>
                    <div className="text-foreground/80 flex justify-between gap-1">
                      <span className="text-foreground/60">Xung:</span>
                      <span className="font-medium">{dayDetail.huong.xung}</span>
                    </div>
                  </div>
                  <div className="space-y-1 pl-2.5">
                    <div className="flex items-center gap-1 font-semibold">
                      <Users className="text-primary size-3" />
                      <span>Tuổi hợp / Kỵ</span>
                    </div>
                    <div className="text-emerald-700 dark:text-emerald-300">
                      <span className="font-semibold">Hợp:</span> {dayDetail.tuoi_hop.join(", ")}
                    </div>
                    <div className="text-rose-700 dark:text-rose-300">
                      <span className="font-semibold">Kỵ:</span> {dayDetail.tuoi_ky.join(", ")}
                    </div>
                  </div>
                </div>

                <div className={`${GLASS_SUB_CLASS} space-y-1 p-2 text-xs`}>
                  <div className="font-semibold">{tUtil("lunarGoodHours")}</div>
                  <div className="grid grid-cols-3 gap-1">
                    {dayDetail.gio_hoang_dao.map((g) => (
                      <div
                        key={`${g.chi}-${g.khung}`}
                        className="rounded-lg border border-white/50 bg-white/40 px-1.5 py-0.5 text-center dark:border-white/10 dark:bg-white/[0.06]"
                      >
                        <div className="text-[11px] leading-tight font-semibold">{g.chi}</div>
                        <div className="text-foreground/65 font-mono text-[10px] leading-tight">
                          {g.khung}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {dayDetail.viec_nen_lam.length > 0 || dayDetail.viec_nen_tranh.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {[
                      {
                        key: "do" as const,
                        title: tUtil("lunarShouldDo"),
                        items: dayDetail.viec_nen_lam,
                        titleClass: "text-emerald-700 dark:text-emerald-300",
                        chipClass:
                          "border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
                      },
                      {
                        key: "avoid" as const,
                        title: tUtil("lunarShouldAvoid"),
                        items: dayDetail.viec_nen_tranh,
                        titleClass: "text-rose-700 dark:text-rose-300",
                        chipClass:
                          "border-rose-500/25 bg-rose-500/10 text-rose-800 dark:text-rose-200",
                      },
                    ]
                      .filter((group) => group.items.length > 0)
                      .map((group) => {
                        const visibleItems = group.items.slice(0, MAX_ACTION_CHIPS);
                        const hasMore = group.items.length > MAX_ACTION_CHIPS;
                        return (
                          <div
                            key={group.key}
                            className={`${GLASS_SUB_CLASS} space-y-1 p-2 text-xs`}
                          >
                            <div
                              className={`flex items-center justify-between font-semibold ${group.titleClass}`}
                            >
                              <span>
                                {group.title}{" "}
                                <span className="font-mono text-[10px] opacity-75">
                                  ({group.items.length})
                                </span>
                              </span>
                              {hasMore ? (
                                <button
                                  type="button"
                                  onClick={() => setExpandedActionGroup(group.key)}
                                  className="cursor-pointer text-[11px] font-medium underline-offset-2 opacity-85 transition hover:underline hover:opacity-100"
                                >
                                  Xem tất cả ›
                                </button>
                              ) : null}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {visibleItems.map((item) => (
                                <span
                                  key={item}
                                  className={`rounded-md border px-1.5 py-0 text-[10px] leading-relaxed ${group.chipClass}`}
                                >
                                  {item}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : null}
              </>
            ) : (
              <div className={`${GLASS_SUB_CLASS} text-foreground/75 p-3 text-xs`}>
                {tUtil("lunarDetailFallback")}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cột phải: Lịch tháng trực quan */}
        <Card className={`${GLASS_CARD_CLASS} flex min-h-0 flex-col`}>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2">
            <div className="flex items-center gap-2">
              <Select
                value={String(viewMonth)}
                onValueChange={(val) => setMonthYear(viewYear, Number(val))}
              >
                <SelectTrigger className="h-8 w-28 rounded-lg bg-white/55 text-xs font-semibold dark:bg-black/30">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTH_OPTIONS.map((m) => (
                    <SelectItem key={m} value={String(m)}>
                      {tUtil("lunarMonthPrefix")} {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={String(viewYear)}
                onValueChange={(val) => setMonthYear(Number(val), viewMonth)}
              >
                <SelectTrigger className="h-8 w-24 rounded-lg bg-white/55 font-mono text-xs font-semibold dark:bg-black/30">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {YEAR_OPTIONS.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={goPrevMonth}
                aria-label={tUtil("lunarPrevMonth")}
                className="size-8 rounded-full border-white/50 bg-white/50 dark:border-white/10 dark:bg-black/30"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={goNextMonth}
                aria-label={tUtil("lunarNextMonth")}
                className="size-8 rounded-full border-white/50 bg-white/50 dark:border-white/10 dark:bg-black/30"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="flex min-h-0 flex-1 flex-col gap-2 px-4 pb-3">
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold tracking-wider uppercase">
              {WEEKDAY_LABELS_VI.map((label, idx) => (
                <div
                  key={label}
                  className={
                    idx === 6
                      ? "text-rose-600 dark:text-rose-400"
                      : idx === 5
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-foreground/65"
                  }
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-1.5">
              {cells.map((cell, idx) => {
                const isToday = cell.isoDate === todayIso;
                const isSelected = cell.isoDate === selectedIso;
                const firstHoliday = cell.holidayItems[0];
                const isSunday = idx % 7 === 6;

                return (
                  <button
                    key={cell.isoDate}
                    type="button"
                    onClick={() => selectDate(cell.isoDate)}
                    className={`relative flex flex-col justify-between rounded-xl border p-1.5 text-left transition-all ${
                      isSelected
                        ? "border-primary bg-primary/15 ring-primary/40 ring-2"
                        : isToday
                          ? "border-primary/50 bg-white/75 dark:bg-white/15"
                          : "border-white/40 bg-white/35 hover:bg-white/60 dark:border-white/10 dark:bg-white/[0.05] dark:hover:bg-white/[0.1]"
                    } ${!cell.isCurrentMonth ? "opacity-35" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span
                        className={`font-mono text-sm leading-none font-bold ${
                          cell.isOfficialHoliday || isSunday
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-foreground"
                        }`}
                      >
                        {cell.solarDay}
                      </span>
                      <div className="flex items-center gap-1">
                        {cell.isRam || cell.isMung1 ? (
                          <span className="size-1.5 rounded-full bg-amber-500" />
                        ) : null}
                        {firstHoliday ? (
                          <span
                            className={`size-1.5 rounded-full ${HOLIDAY_DOT_CLASS[firstHoliday.category]}`}
                          />
                        ) : null}
                        <span
                          className={`font-mono text-[10px] leading-none ${
                            cell.isRam || cell.isMung1
                              ? "font-bold text-amber-600 dark:text-amber-400"
                              : "text-foreground/55"
                          }`}
                        >
                          {cell.isMung1 ? `${cell.lunarDay}/${cell.lunarMonth}` : cell.lunarDay}
                          {cell.lunarIsLeap ? "N" : ""}
                        </span>
                      </div>
                    </div>

                    {firstHoliday ? (
                      <div
                        className={`truncate rounded px-1 py-0.5 text-[9px] leading-tight font-medium ${HOLIDAY_PILL_CLASS[firstHoliday.category]}`}
                      >
                        {firstHoliday.name}
                      </div>
                    ) : (
                      <div className="h-3.5" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
              <div className="text-foreground/75 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-rose-500" />
                  {tUtil("lunarLegendHoliday")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-amber-500" />
                  {tUtil("lunarLegendRam")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  {tUtil("lunarLegendEvent")}
                </span>
              </div>
              <span className="text-foreground/65 font-medium">{tUtil("lunarSource")}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={expandedActionGroup !== null}
        onOpenChange={(open) => {
          if (!open) setExpandedActionGroup(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle
              className={
                expandedActionGroup === "do"
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-rose-700 dark:text-rose-300"
              }
            >
              {expandedActionGroup === "do" ? tUtil("lunarShouldDo") : tUtil("lunarShouldAvoid")} (
              {expandedActionGroup === "do"
                ? (dayDetail?.viec_nen_lam.length ?? 0)
                : (dayDetail?.viec_nen_tranh.length ?? 0)}
              )
            </DialogTitle>
            <DialogDescription>
              {selectedWeekday} · {formatExplicitDate(selectedIso)}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {(expandedActionGroup === "do"
              ? (dayDetail?.viec_nen_lam ?? [])
              : (dayDetail?.viec_nen_tranh ?? [])
            ).map((item) => (
              <span
                key={item}
                className={`rounded-md border px-2 py-0.5 text-xs ${
                  expandedActionGroup === "do"
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                    : "border-rose-500/25 bg-rose-500/10 text-rose-800 dark:text-rose-200"
                }`}
              >
                {item}
              </span>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
