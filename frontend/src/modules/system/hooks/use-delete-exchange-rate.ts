"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { currencyKeys } from "../constants/query-keys";
import { exchangeRateService } from "../services/exchange-rate.service";

/**
 * Quản lý thao tác ghi tỷ giá, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa tỷ giá tay.
 */
export function useDeleteExchangeRate() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `exchangeRateService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => exchangeRateService.delete(id),
    invalidate: [currencyKeys.rates.all],
    success: "deleted",
  });
}
