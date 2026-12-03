"use client";

import { useQuery } from "@tanstack/react-query";

import { financeKeys } from "../constants/query-keys";
import { platformTaxRateService } from "../services/platform-tax-rate.service";

/**
 * Quản lý truy vấn mốc khấu trừ của nền tảng, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param platformId - Nền tảng.
 * @returns Lịch sử khấu trừ mới nhất trước.
 */
export function usePlatformTaxRates(platformId: string) {
  return useQuery({
    queryKey: financeKeys.taxRates(platformId),
    /**
     * Thực hiện `platformTaxRateService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `platformTaxRateService.list`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => platformTaxRateService.list(platformId, signal),
  });
}
