"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "./use-permission";
import { CURRENCY_PERMISSIONS } from "../permissions/currency-permission";
import { currencyKeys } from "../constants/query-keys";
import { currencyService } from "../services/currency.service";

/**
 * Tải tiền tệ cho ô chọn theo thứ tự cấu hình, chỉ chạy khi có quyền đọc.
 *
 * @param enabled - Bật query khi caller cần dữ liệu; vẫn phải có quyền đọc tiền tệ.
 * @returns Query toàn danh mục tiền tệ, cache 5 phút và truyền signal cho service.
 */
export function useCurrencyOptions(enabled = true) {
  const canRead = usePermission(CURRENCY_PERMISSIONS.read);
  return useQuery({
    queryKey: currencyKeys.currencies.options(),
    /**
     * Lấy danh mục theo thứ tự với signal do React Query quản lý.
     *
     * @param options - Ngữ cảnh query chứa AbortSignal để hủy request.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Promise toàn danh mục tiền tệ từ service.
     */
    queryFn: ({ signal }) => currencyService.listAll({ ordering: "position" }, signal),
    staleTime: 300_000,
    enabled: enabled && canRead,
  });
}
