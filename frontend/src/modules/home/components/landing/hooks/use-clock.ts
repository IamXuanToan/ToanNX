"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { useSyncExternalStore } from "react";

import {
  APP_NUMBER_LOCALE,
  CHINESE_LUNAR_LOCALE,
  DEFAULT_TIMEZONE,
  EN_NUMBER_LOCALE,
} from "@/shares/constants/locale";
import {
  ensureServerTimeSynced,
  getSyncedNow,
  subscribeServerTime,
} from "@/shares/lib/server-time";

import type { ClockSnapshot } from "../../../types/clock.types";

const SERVER_SNAPSHOT: ClockSnapshot = {
  hours12: "--:--",
  hours24: "--:--",
  seconds: "--",
  period: "--",
  periodEn: "--",
  dateString: "",
  dateStringVi: "",
  dateStringEn: "",
  lunarDate: "--/--",
  lunarYear: "",
  lunarYearVi: "",
  lunarYearEn: "",
  dayOfYear: 0,
  totalDays: 365,
  weekOfYear: 0,
  dayProgress: 0,
  yearProgress: 0,
};

const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"] as const;

const CHI = [
  "Tý",
  "Sửu",
  "Dần",
  "Mão",
  "Thìn",
  "Tỵ",
  "Ngọ",
  "Mùi",
  "Thân",
  "Dậu",
  "Tuất",
  "Hợi",
] as const;

/**
 * Tính các giá trị đồng hồ cần hiển thị tại thời điểm hiện tại.
 *
 * @param now - Mốc thời gian hiện tại dùng khi tính đồng hồ hoặc khoảng thời gian.
 * @returns ClockSnapshot gồm giờ 12h/24h, ngày song ngữ, ngày âm và tiến độ ngày/năm tính từ now theo múi giờ hệ thống.
 */
function calculateClockSnapshot(now: Date): ClockSnapshot {
  // 1. Phân tách giờ 12h (song ngữ VI/EN) và 24h
  const parts12 = new Intl.DateTimeFormat(APP_NUMBER_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).formatToParts(now);

  const parts12En = new Intl.DateTimeFormat(EN_NUMBER_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(now);

  const parts24 = new Intl.DateTimeFormat(APP_NUMBER_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);

  let h12 = "00";
  let m12 = "00";
  let s12 = "00";
  let p12 = "";
  let p12En = "";
  for (const p of parts12) {
    if (p.type === "hour") h12 = p.value;
    if (p.type === "minute") m12 = p.value;
    if (p.type === "second") s12 = p.value;
    if (p.type === "dayPeriod") p12 = p.value;
  }
  for (const p of parts12En) {
    if (p.type === "dayPeriod") p12En = p.value;
  }

  let h24 = "00";
  let m24 = "00";
  for (const p of parts24) {
    if (p.type === "hour") h24 = p.value;
    if (p.type === "minute") m24 = p.value;
  }

  // 2. Ngày Dương lịch (hỗ trợ cả tiếng Việt và tiếng Anh)
  const dateStringVi = now.toLocaleDateString(APP_NUMBER_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const dateStringEn = now.toLocaleDateString(EN_NUMBER_LOCALE, {
    timeZone: DEFAULT_TIMEZONE,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // 3. Âm lịch Việt Nam
  let lunarDate = "--/--";
  let lunarYearVi = "";
  let lunarYearEn = "";
  try {
    const lunarParts = new Intl.DateTimeFormat(CHINESE_LUNAR_LOCALE, {
      timeZone: DEFAULT_TIMEZONE,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(now);
    let lDay = "01";
    let lMonth = "01";
    let lYear = 2026;
    for (const p of lunarParts) {
      if (p.type === "day") lDay = p.value;
      if (p.type === "month") lMonth = p.value;
      if ((p.type as string) === "relatedYear" || p.type === "year") {
        lYear = parseInt(p.value, 10);
      }
    }
    const can = CAN[(lYear + 6) % 10];
    const chi = CHI[(lYear + 8) % 12];
    lunarDate = `${lDay}/${lMonth}`;
    lunarYearVi = `Năm ${can} ${chi}`;
    lunarYearEn = `Year of ${can} ${chi}`;
  } catch {
    lunarDate = "--/--";
    lunarYearVi = "Âm lịch";
    lunarYearEn = "Lunar Calendar";
  }

  // 4. Thống kê lịch: Ngày trong năm, Tuần trong năm, Tiến độ ngày %
  const calendar = getSystemCalendarDate(now);
  const year = calendar.getFullYear();
  const calendarUtc = new Date(
    Date.UTC(
      year,
      calendar.getMonth(),
      calendar.getDate(),
      calendar.getHours(),
      calendar.getMinutes(),
      calendar.getSeconds(),
    ),
  );
  const startOfYear = Date.UTC(year, 0, 1);
  const diff = calendarUtc.getTime() - startOfYear;
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay) + 1;
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const totalDays = isLeap ? 366 : 365;

  const target = new Date(calendarUtc.valueOf());
  const dayNr = (calendarUtc.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setUTCMonth(0, 1);
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay() + 7) % 7));
  }
  const weekOfYear = Math.max(1, 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000));

  const h = calendar.getHours();
  const m = calendar.getMinutes();
  const s = calendar.getSeconds();
  const dayProgress = Math.min(
    100,
    Math.max(0, Math.round(((h * 3600 + m * 60 + s) / 86400) * 100)),
  );
  const yearProgress = Math.min(100, Math.max(0, Math.round((dayOfYear / totalDays) * 100)));

  return {
    hours12: `${h12}:${m12}`,
    hours24: `${h24}:${m24}`,
    seconds: s12,
    period: p12,
    periodEn: p12En,
    dateString: dateStringVi,
    dateStringVi,
    dateStringEn,
    lunarDate,
    lunarYear: lunarYearVi,
    lunarYearVi,
    lunarYearEn,
    dayOfYear,
    totalDays,
    weekOfYear,
    dayProgress,
    yearProgress,
  };
}

let currentClientSnapshot: ClockSnapshot = SERVER_SNAPSHOT;

/**
 * Đọc snapshot hiện tại của nguồn trạng thái phía trình duyệt.
 *
 * @returns ClockSnapshot phía client đang được subscription cập nhật, giữ cùng tham chiếu đến lần cập nhật kế tiếp.
 */
function getClientSnapshot(): ClockSnapshot {
  return currentClientSnapshot;
}

/**
 * Cung cấp snapshot dự phòng ổn định khi khởi tạo ở server.
 *
 * @returns SERVER_SNAPSHOT ổn định với các giá trị chờ, dùng khi render server và hydration.
 */
function getServerSnapshot(): ClockSnapshot {
  return SERVER_SNAPSHOT;
}

/**
 * Đăng ký theo dõi nguồn trạng thái và trả hàm hủy theo dõi.
 *
 * @param callback - Hàm nhận thông báo thay đổi trạng thái.
 * @returns Hàm cleanup để hủy đăng ký sự kiện hoặc nguồn trạng thái đã theo dõi.
 */
function subscribe(callback: () => void) {
  /**
   * Tính lại snapshot đồng hồ từ giờ đã đồng bộ và thông báo subscriber.
   */
  const update = () => {
    currentClientSnapshot = calculateClockSnapshot(getSyncedNow());
    callback();
  };

  void ensureServerTimeSynced();
  const unsubscribeSync = subscribeServerTime(update);
  update();
  const id = setInterval(update, 1000);
  return () => {
    clearInterval(id);
    unsubscribeSync();
  };
}

/**
 * Hook truy xuất thời gian thực GMT+7 (Hồ Chí Minh) an toàn với hydration React 19.
 *
 * @returns Trạng thái và các thao tác `clock`, gồm `hours12`, `hours24`, `seconds`, `period`, `periodEn`,
 * `dateString`, `dateStringVi`, `dateStringEn`, `lunarDate`, `lunarYear`, `lunarYearVi`, `lunarYearEn`,
 * `dayOfYear`, `totalDays`, `weekOfYear`, `dayProgress`, `yearProgress`.
 */
export function useClock(): ClockSnapshot {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
