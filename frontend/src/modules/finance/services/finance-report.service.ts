import { apiClient } from "@/shares/lib/api/api-client";

import { FINANCE_API_ENDPOINTS } from "../constants/api-endpoints";
import type { ReportFilters, ReportMonthly, ReportSummary } from "../types/finance-report.types";

/** Service báo cáo (BE `finance/services/finance_report_service.py`). */
export const financeReportService = {
  /** @param year - Năm. @param month - Tháng (null = cả năm). @param owner - Lọc theo người dùng. @returns Báo cáo. */
  async summary(
    year: number,
    month: number | null,
    owner?: string | null,
    signal?: AbortSignal,
    filters: ReportFilters = {},
  ): Promise<ReportSummary> {
    return (
      await apiClient.get<ReportSummary>(FINANCE_API_ENDPOINTS.reportSummary, {
        query: { ...filters, year, month: month ?? undefined, owner: owner || undefined },
        signal,
      })
    ).data;
  },

  async export(
    year: number,
    month: number | null,
    owner: string | null,
    filters: ReportFilters,
    exportFormat: "xlsx" | "docx",
  ): Promise<Blob> {
    return apiClient.getBlob(FINANCE_API_ENDPOINTS.reportExport, {
      query: { ...filters, year, month: month ?? undefined, owner, exportFormat },
      timeoutMs: 20000,
    });
  },

  /** @param year - Năm. @param owner - Lọc theo người dùng. @returns 12 tháng năm chọn + năm trước. */
  async monthly(
    year: number,
    owner?: string | null,
    signal?: AbortSignal,
    filters: ReportFilters = {},
  ): Promise<ReportMonthly> {
    return (
      await apiClient.get<ReportMonthly>(FINANCE_API_ENDPOINTS.reportMonthly, {
        query: { ...filters, year, owner: owner || undefined },
        signal,
      })
    ).data;
  },
};
