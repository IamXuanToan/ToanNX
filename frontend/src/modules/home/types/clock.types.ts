/**
 * Dữ liệu gồm `hours12`, `hours24`, `seconds`, `period`, `periodEn`, `dateString`, `dateStringVi`, `dateStringEn`, `lunarDate`, `lunarYear`, `lunarYearVi`, `lunarYearEn`, `dayOfYear`, `totalDays`, `weekOfYear`, `dayProgress`, `yearProgress`, dùng trong phần xử lý tương ứng của module.
 */
export interface ClockSnapshot {
  hours12: string;
  hours24: string;
  seconds: string;
  period: string;
  periodEn: string;
  dateString: string;
  dateStringVi: string;
  dateStringEn: string;
  lunarDate: string;
  lunarYear: string;
  lunarYearVi: string;
  lunarYearEn: string;
  dayOfYear: number;
  totalDays: number;
  weekOfYear: number;
  dayProgress: number;
  yearProgress: number;
}
