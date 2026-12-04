import { createResourceKeys } from "@/shares/lib/api/resource-keys";

/** Phạm vi chung của query key module Tài chính (invalidate cả module bằng `financeKeys.all`). */
export const FINANCE_SCOPE = "finance";

/** Query key của module Tài chính. */
export const financeKeys = {
  invoiceTypes: createResourceKeys(FINANCE_SCOPE, "invoice-types"),
  all: [FINANCE_SCOPE] as const,
  incomes: createResourceKeys(FINANCE_SCOPE, "incomes"),
  invoices: createResourceKeys(FINANCE_SCOPE, "invoices"),
  platforms: createResourceKeys(FINANCE_SCOPE, "platforms"),
  rules: createResourceKeys(FINANCE_SCOPE, "rules"),
  /**
   * Dựng khóa React Query `taxRates` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param platformId - Khóa chính nền tảng thu nhập liên quan.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  taxRates: (platformId: string) => [FINANCE_SCOPE, "tax-rates", platformId] as const,
  /**
   * Dựng khóa React Query `taxRateResolve` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param platformId - Khóa chính nền tảng thu nhập liên quan.
   * @param date - Ngày hoặc mốc thời gian cần xử lý.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  taxRateResolve: (platformId: string, date: string) =>
    [FINANCE_SCOPE, "tax-rate", platformId, date] as const,
  /**
   * Dựng khóa React Query `reportSummary` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  reportSummary: (filters: object) => [FINANCE_SCOPE, "report-summary", filters] as const,
  /**
   * Dựng khóa React Query `reportMonthly` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param year - Năm dương lịch cần hiển thị hoặc lọc dữ liệu.
   * @param owner - Chủ sở hữu hoặc các ID chủ sở hữu được chọn trong bộ lọc.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  reportMonthly: (year: number, owner?: string | null) =>
    [FINANCE_SCOPE, "report-monthly", { year, owner: owner ?? null }] as const,
  /**
   * Dựng khóa React Query `sepay` để phân biệt phạm vi và tham số truy vấn.
   *
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  sepay: () => [FINANCE_SCOPE, "sepay"] as const,
};
