"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { currencyKeys } from "../constants/query-keys";
import { currencyService } from "../services/currency.service";

/**
 * Quản lý thao tác ghi tiền tệ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa tiền tệ.
 */
export function useDeleteCurrency() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `currencyService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => currencyService.delete(id),
    invalidate: [currencyKeys.currencies.all],
    success: "deleted",
  });
}
