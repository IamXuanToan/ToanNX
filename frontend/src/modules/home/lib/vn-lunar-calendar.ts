import { SolarDate } from "@nghiavuive/lunar_date_vi";

import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";
import { getSyncedNow } from "@/shares/lib/server-time";

import vnHolidaysData from "../constants/vn-holidays.json";

/**
 * Phân loại ngày lễ/sự kiện hiển thị trên Lịch Âm Dương.
 */
export type HolidayCategory =
  | "public_holiday"
  | "commemorative_day"
  | "traditional_festival"
  | "international_day"
  | "regional_festival";

/**
 * Thông tin một ngày lễ hoặc sự kiện kèm phân loại hiển thị.
 */
export interface HolidayItem {
  name: string;
  category: HolidayCategory;
}

/**
 * Dữ liệu đầy đủ của một ô ngày trong lưới lịch tháng (42 ô).
 */
export interface LunarCalendarCell {
  isoDate: string;
  solarDay: number;
  solarMonth: number;
  solarYear: number;
  isCurrentMonth: boolean;
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  lunarIsLeap: boolean;
  isRam: boolean;
  isMung1: boolean;
  isTetEve: boolean;
  isOfficialHoliday: boolean;
  holidays: string[];
  holidayItems: HolidayItem[];
}

/**
 * Khoảng năm dương lịch có hiệu lực của một mốc ngày lễ (`fromYear` / `toYear`).
 */
interface YearRangeEntry {
  fromYear?: number;
  toYear?: number;
}

/**
 * Kiểm tra một mục ngày lễ có hiệu lực trong năm dương lịch đang xét không.
 *
 * @param entry - Mục ngày lễ có thể chứa `fromYear` và `toYear`.
 * @param solarYear - Năm dương lịch cần kiểm tra.
 * @returns `true` nếu năm nằm trong khoảng hiệu lực.
 */
function isEntryActiveInYear(entry: YearRangeEntry, solarYear: number): boolean {
  if (typeof entry.fromYear === "number" && solarYear < entry.fromYear) return false;
  if (typeof entry.toYear === "number" && solarYear > entry.toYear) return false;
  return true;
}

/**
 * Chuyển đổi một ngày dương lịch sang thông tin âm lịch và tiết khí Việt Nam (UTC+7)
 * bằng thư viện `@nghiavuive/lunar_date_vi`.
 *
 * @param year - Năm dương lịch.
 * @param month - Tháng dương lịch (1..12).
 * @param day - Ngày dương lịch (1..31).
 * @returns Bộ `{ lunarDay, lunarMonth, lunarYear, lunarIsLeap, solarTerm }`.
 */
export function getVnLunarParts(
  year: number,
  month: number,
  day: number,
): {
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  lunarIsLeap: boolean;
  solarTerm: string;
} {
  const lunarDate = new SolarDate({ day, month, year }).toLunarDate();
  const lunar = lunarDate.get();
  return {
    lunarDay: lunar.day,
    lunarMonth: lunar.month,
    lunarYear: lunar.year,
    lunarIsLeap: Boolean(lunar.leap_month),
    solarTerm: lunarDate.getSolarTerm(),
  };
}

/**
 * Tạo chuỗi `YYYY-MM-DD` từ năm, tháng, ngày.
 *
 * @param year - Năm.
 * @param month - Tháng (1..12).
 * @param day - Ngày (1..31).
 * @returns Chuỗi ISO `YYYY-MM-DD`.
 */
export function formatIsoDateParts(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Tự động xác định ngày nghỉ liền kề Quốc khánh `02/09` (`01/09` hoặc `03/09`)
 * cho mọi năm nhằm tối ưu kỳ nghỉ liền cuối tuần theo thông lệ Việt Nam:
 * - Nếu `02/09` là Thứ Hai (1), Thứ Năm (4) hoặc Chủ Nhật (0) → nghỉ thêm `03/09`.
 * - Các thứ còn lại (Thứ Ba, Thứ Tư, Thứ Sáu, Thứ Bảy) → nghỉ thêm `01/09`.
 *
 * @param year - Năm dương lịch.
 * @returns Ngày `1` hoặc `3` trong tháng 9.
 */
function getNationalDayAdjacentDay(year: number): 1 | 3 {
  const weekday = new Date(Date.UTC(year, 8, 2)).getUTCDay();
  if (weekday === 0 || weekday === 1 || weekday === 4) {
    return 3;
  }
  return 1;
}

/**
 * Tra cứu danh sách ngày lễ Việt Nam (Dương lịch, Âm lịch, lễ hội vùng miền,
 * ngày nghỉ liền kề Quốc khánh 02/09, Đêm Giao thừa và Tết Thanh Minh) cho một ô ngày.
 *
 * @param solarYear - Năm dương lịch.
 * @param solarMonth - Tháng dương lịch.
 * @param solarDay - Ngày dương lịch.
 * @param lunarMonth - Tháng âm lịch.
 * @param lunarDay - Ngày âm lịch.
 * @param lunarIsLeap - Có phải tháng nhuận không.
 * @param solarTerm - Tiết khí của ngày đang xét.
 * @param prevSolarTerm - Tiết khí của ngày hôm trước (để xác định đúng ngày đầu tiết Thanh Minh).
 * @param nextDayLunar - Thông tin âm lịch của ngày hôm sau (nhận diện Đêm Giao thừa kể cả năm 29 Tết).
 * @param nextDayLunar.lunarDay - Giá trị ngày âm của phần giao diện hiện tại.
 * @param nextDayLunar.lunarMonth - Giá trị tháng âm của phần giao diện hiện tại.
 * @param nextDayLunar.lunarIsLeap - Cờ tháng nhuận âm lịch của ngày được chuyển đổi.
 * @returns Danh sách ngày lễ kèm phân loại, cờ nghỉ lễ hưởng lương và cờ Đêm Giao thừa.
 */
function resolveDayHolidays(
  solarYear: number,
  solarMonth: number,
  solarDay: number,
  lunarMonth: number,
  lunarDay: number,
  lunarIsLeap: boolean,
  solarTerm: string,
  prevSolarTerm: string,
  nextDayLunar: { lunarDay: number; lunarMonth: number; lunarIsLeap: boolean },
): {
  holidays: string[];
  holidayItems: HolidayItem[];
  isOfficialHoliday: boolean;
  isTetEve: boolean;
} {
  const holidayItems: HolidayItem[] = [];
  let isOfficialHoliday = false;

  for (const entry of vnHolidaysData.solar) {
    if (
      isEntryActiveInYear(entry, solarYear) &&
      entry.month === solarMonth &&
      entry.day === solarDay
    ) {
      const category = entry.category as HolidayCategory;
      holidayItems.push({ name: entry.name, category });
      if (category === "public_holiday") isOfficialHoliday = true;
    }
  }

  if (!lunarIsLeap) {
    for (const entry of vnHolidaysData.lunar) {
      if (entry.month === lunarMonth && entry.day === lunarDay) {
        const category = entry.category as HolidayCategory;
        holidayItems.push({ name: entry.name, category });
        if (category === "public_holiday") isOfficialHoliday = true;
      }
    }
  }

  if (solarMonth === 9 && solarDay === getNationalDayAdjacentDay(solarYear)) {
    isOfficialHoliday = true;
    holidayItems.push({
      name: "Nghỉ lễ Quốc khánh (liền kề)",
      category: "public_holiday",
    });
  }

  const isTetEve =
    lunarMonth === 12 &&
    nextDayLunar.lunarDay === 1 &&
    nextDayLunar.lunarMonth === 1 &&
    !nextDayLunar.lunarIsLeap;

  if (isTetEve) {
    isOfficialHoliday = true;
    holidayItems.push({ name: "Đêm Giao thừa", category: "public_holiday" });
  }

  if (solarTerm === "Thanh minh" && prevSolarTerm !== "Thanh minh") {
    holidayItems.push({ name: "Tết Thanh Minh", category: "traditional_festival" });
  }

  return {
    holidays: holidayItems.map((item) => item.name),
    holidayItems,
    isOfficialHoliday,
    isTetEve,
  };
}

/**
 * Xây dựng lưới lịch 42 ô (6 tuần × 7 ngày, bắt đầu từ Thứ Hai) cho một tháng dương lịch,
 * dùng thư viện `@nghiavuive/lunar_date_vi` (UTC+7) và bảng ngày lễ Việt Nam trong `vn-holidays.json`.
 *
 * @param year - Năm dương lịch.
 * @param month - Tháng dương lịch (1..12).
 * @returns Mảng 42 ô ngày cho lưới lịch tháng.
 */
export function buildLunarMonthGrid(year: number, month: number): LunarCalendarCell[] {
  const firstDayOfMonth = new Date(Date.UTC(year, month - 1, 1, 5, 0, 0));
  const weekdayMonStart = (firstDayOfMonth.getUTCDay() + 6) % 7;
  const startOffset = -weekdayMonStart;

  const cells: LunarCalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const current = new Date(Date.UTC(year, month - 1, 1 + startOffset + i, 5, 0, 0));
    const sYear = current.getUTCFullYear();
    const sMonth = current.getUTCMonth() + 1;
    const sDay = current.getUTCDate();

    const lunar = getVnLunarParts(sYear, sMonth, sDay);
    const prevDate = new Date(current.getTime() - 86_400_000);
    const prevLunar = getVnLunarParts(
      prevDate.getUTCFullYear(),
      prevDate.getUTCMonth() + 1,
      prevDate.getUTCDate(),
    );
    const nextDate = new Date(current.getTime() + 86_400_000);
    const nextLunar = getVnLunarParts(
      nextDate.getUTCFullYear(),
      nextDate.getUTCMonth() + 1,
      nextDate.getUTCDate(),
    );

    const { holidays, holidayItems, isOfficialHoliday, isTetEve } = resolveDayHolidays(
      sYear,
      sMonth,
      sDay,
      lunar.lunarMonth,
      lunar.lunarDay,
      lunar.lunarIsLeap,
      lunar.solarTerm,
      prevLunar.solarTerm,
      nextLunar,
    );

    cells.push({
      isoDate: formatIsoDateParts(sYear, sMonth, sDay),
      solarDay: sDay,
      solarMonth: sMonth,
      solarYear: sYear,
      isCurrentMonth: sYear === year && sMonth === month,
      lunarDay: lunar.lunarDay,
      lunarMonth: lunar.lunarMonth,
      lunarYear: lunar.lunarYear,
      lunarIsLeap: lunar.lunarIsLeap,
      isRam: lunar.lunarDay === 15,
      isMung1: lunar.lunarDay === 1,
      isTetEve,
      isOfficialHoliday,
      holidays,
      holidayItems,
    });
  }

  return cells;
}

/**
 * Lấy chuỗi ngày hôm nay (`YYYY-MM-DD`) theo múi giờ Việt Nam UTC+7.
 *
 * @returns Chuỗi `YYYY-MM-DD`.
 */
export function getTodayVnIsoDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: DEFAULT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(getSyncedNow());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}
