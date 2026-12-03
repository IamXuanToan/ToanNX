"use client";

import { useQuery } from "@tanstack/react-query";

import { currencyKeys } from "../constants/query-keys";
import { currencyService } from "../services/currency.service";

/**
 * Quản lý truy vấn tiền tệ, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param id - Tiền tệ.
 * @returns Chi tiết.
 */
export function useCurrency(id: string) {
  return useQuery({
    queryKey: currencyKeys.currencies.detail(id),
    /**
     * Thực hiện `currencyService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `currencyService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => currencyService.get(id, signal),
  });
}
