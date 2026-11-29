"use client";

import { useQuery } from "@tanstack/react-query";

import type { ReportFilters } from "../types/finance-report.types";
import { financeKeys } from "../constants/query-keys";
import { financeReportService } from "../services/finance-report.service";

/** @param year - Năm. @param owner - Lọc theo người dùng. @param options - Tùy chọn bật/tắt truy vấn. @returns Dữ liệu dashboard theo tháng. */
export function useReportMonthly(
  year: number,
  owner?: string | null,
  options: { enabled?: boolean; filters?: ReportFilters } = {},
) {
  return useQuery({
    queryKey: [...financeKeys.reportMonthly(year, owner), options.filters],
    queryFn: ({ signal }) => financeReportService.monthly(year, owner, signal, options.filters),
    enabled: options.enabled ?? true,
  });
}
