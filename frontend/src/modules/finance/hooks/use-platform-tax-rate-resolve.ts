"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { financeKeys } from "../constants/query-keys";
import { PLATFORM_PERMISSIONS } from "../permissions/platform-permission";
import { platformTaxRateService } from "../services/platform-tax-rate.service";

/**
 * Quản lý truy vấn mốc khấu trừ của nền tảng, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param platformId - Nền tảng (trống = không tra).
 * @param date - Ngày nhận.
 * @returns Mốc áp dụng.
 */
export function usePlatformTaxRateResolve(platformId: string | null | undefined, date: string) {
  const canRead = usePermission(PLATFORM_PERMISSIONS.read);
  return useQuery({
    queryKey: financeKeys.taxRateResolve(platformId ?? "", date),
    /**
     * Thực hiện `platformTaxRateService.resolve` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `platformTaxRateService.resolve`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => platformTaxRateService.resolve(platformId ?? "", date, signal),
    enabled: Boolean(platformId && date) && canRead,
  });
}
