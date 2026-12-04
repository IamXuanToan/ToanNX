/** Bộ lọc dùng chung tổng hợp, biểu đồ và bản xuất. */
export type ReportFilters = {
  scope?: "PERSONAL" | "ADMIN";
  platform?: string;
  currency?: string;
  taxStatus?: string;
  source?: string;
  amountStatus?: string;
  search?: string;
  needsReview?: boolean;
  hasInvoice?: boolean;
};

/** Các tổng của báo cáo (VNĐ, chuỗi số nguyên). */
export type ReportTotals = {
  count: number;
  total: string;
  withheld: string;
  tax: string;
  notWithheld: string;
  unclassified: string;
};

/**
 * Cấu trúc dữ liệu `ReportMonth` dùng cho báo cáo thu nhập theo các trường được khai báo.
 */
export type ReportMonth = ReportTotals & { month: number };

/**
 * Cấu trúc dữ liệu `ReportPlatformRow` dùng cho báo cáo thu nhập theo các trường được khai báo.
 */
export type ReportPlatformRow = ReportTotals & {
  platformId: string | null;
  platform: string;
  color?: string;
  taxWithheld: boolean;
  taxRate: string;
};

/**
 * Dữ liệu gồm `currency`, `symbol`, `decimalPlaces`, `count`, `original`, `total`, dùng trong phần xử lý tương ứng của module.
 */
export type ReportCurrencyRow = {
  currency: string;
  symbol: string;
  decimalPlaces: number;
  count: number;
  original: string;
  total: string;
};

/** Dữ liệu tổng hợp thu nhập theo contract `ReportSummaryResponseSerializer` của backend. */
export type ReportSummary = {
  year: number;
  month: number | null;
  totals: ReportTotals & { needsReview: number };
  byPlatform: ReportPlatformRow[];
  byMonth: ReportMonth[];
  byCurrency: ReportCurrencyRow[];
};

/** Số liệu thu nhập theo tháng cho dashboard từ `ReportMonthlyResponseSerializer` của backend. */
export type ReportMonthly = {
  year: number;
  months: ReportMonth[];
  previousMonths: ReportMonth[];
  byPlatform: { month: number; platform: string; color?: string; total: string }[];
};
