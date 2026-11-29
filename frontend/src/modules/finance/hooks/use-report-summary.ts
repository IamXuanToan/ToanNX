"use client";

import { useQuery } from "@tanstack/react-query";

import type { ReportFilters } from "../types/finance-report.types";
import { financeKeys } from "../constants/query-keys";
import { financeReportService } from "../services/finance-report.service";

/** @param year - Năm. @param month - Tháng hoặc null. @param owner - Lọc theo người dùng. @param options - Tùy chọn bật/tắt truy vấn. @returns Báo cáo. */
export function useReportSummary(
  year: number,
  month: number | null,
  owner?: string | null,
  options: { enabled?: boolean; filters?: ReportFilters } = {},
) {
  return useQuery({
    queryKey: financeKeys.reportSummary({ year, month, owner: owner ?? null, ...options.filters }),
    queryFn: ({ signal }) =>
      financeReportService.summary(year, month, owner, signal, options.filters),
    enabled: options.enabled ?? true,
  });
}
