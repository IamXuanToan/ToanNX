"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "./use-permission";
import { EXCHANGE_RATE_PERMISSIONS } from "../permissions/exchange-rate-permission";
import { currencyKeys } from "../constants/query-keys";
import { exchangeRateService } from "../services/exchange-rate.service";

/**
 * Quản lý truy vấn tỷ giá, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param currencyId - Ngoại tệ (trống = không tra).
 * @param date - Ngày.
 * @returns Tỷ giá tự động cho ngày.
 */
export function useExchangeRateResolve(currencyId: string | undefined, date: string) {
  const canRead = usePermission(EXCHANGE_RATE_PERMISSIONS.read);
  return useQuery({
    queryKey: currencyKeys.resolve(currencyId ?? "", date),
    /**
     * Thực hiện `exchangeRateService.resolve` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `exchangeRateService.resolve`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => exchangeRateService.resolve(currencyId ?? "", date, signal),
    enabled: Boolean(currencyId && date) && canRead,
    retry: false,
  });
}
