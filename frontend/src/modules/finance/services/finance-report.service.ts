import { apiClient } from "@/shares/lib/api/api-client";

import { FINANCE_API_ENDPOINTS } from "../constants/api-endpoints";
import type { ReportFilters, ReportMonthly, ReportSummary } from "../types/finance-report.types";

/** Service báo cáo (BE `finance/services/finance_report_service.py`). */
export const financeReportService = {
  /**
   * Thực hiện thao tác `summary` trên API báo cáo thu nhập, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param year - Năm.
   * @param month - Tháng (null = cả năm).
   * @param owner - Lọc theo người dùng.
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request. Mặc định `{}`.
   * @returns
   * Báo cáo.
   */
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

  /**
   * Thực hiện thao tác `export` trên API báo cáo thu nhập, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param year - Năm dương lịch cần hiển thị hoặc lọc dữ liệu.
   * @param month - Tháng dương lịch cần hiển thị hoặc lọc dữ liệu.
   * @param owner - Chủ sở hữu hoặc các ID chủ sở hữu được chọn trong bộ lọc.
   * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
   * @param exportFormat - Định dạng file xuất báo cáo được yêu cầu.
   * @returns Promise chứa Blob của file báo cáo xuất từ API, để caller lưu hoặc tải xuống.
   */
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

  /**
   * Thực hiện thao tác `monthly` trên API báo cáo thu nhập, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param year - Năm.
   * @param owner - Lọc theo người dùng.
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request. Mặc định `{}`.
   * @returns 12 tháng năm chọn + năm trước.
   */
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
