/** Ngày nguồn dùng cho chuyển đổi lịch Việt Nam UTC+7. */
export type CalendarConversionInput = {
  calendarType: "SOLAR" | "LUNAR";
  dueDate?: string;
  lunarDay?: number;
  lunarMonth?: number;
  lunarYear?: number;
  lunarIsLeapMonth?: boolean;
  recurrence?: string;
  lunarMissingDayPolicy?: string;
  lunarLeapPolicy?: string;
};

/** Cặp ngày đã được backend kiểm chứng. */
export type CalendarConversion = {
  dueDate: string;
  lunarDay: number;
  lunarMonth: number;
  lunarYear: number;
  lunarIsLeapMonth: boolean;
};
