"use client";

import { useQuery } from "@tanstack/react-query";

import type { ReportFilters } from "../types/finance-report.types";
import { financeKeys } from "../constants/query-keys";
import { financeReportService } from "../services/finance-report.service";

/**
 * Quản lý truy vấn `report-summary`, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param year - Năm.
 * @param month - Tháng hoặc null.
 * @param owner - Lọc theo người dùng.
 * @param options -
 * Tùy chọn bật/tắt truy vấn.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @param options.filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @returns Báo cáo.
 */
export function useReportSummary(
  year: number,
  month: number | null,
  owner?: string | null,
  options: { enabled?: boolean; filters?: ReportFilters } = {},
) {
  return useQuery({
    queryKey: financeKeys.reportSummary({ year, month, owner: owner ?? null, ...options.filters }),
    /**
     * Thực hiện `financeReportService.summary` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `financeReportService.summary`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) =>
      financeReportService.summary(year, month, owner, signal, options.filters),
    enabled: options.enabled ?? true,
  });
}
