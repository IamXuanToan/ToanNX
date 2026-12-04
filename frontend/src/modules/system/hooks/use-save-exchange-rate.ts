"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { currencyKeys } from "../constants/query-keys";
import { exchangeRateService } from "../services/exchange-rate.service";
import type { ExchangeRate, ExchangeRateInput } from "../types/currency.types";

/**
 * Quản lý thao tác ghi tỷ giá, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation lưu tỷ giá tay.
 */
export function useSaveExchangeRate() {
  return useResourceMutation<{ id?: string; input: ExchangeRateInput }, ExchangeRate>({
    /**
     * Thực hiện `exchangeRateService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `input`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `exchangeRateService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ id, input }) =>
      id ? exchangeRateService.update(id, input) : exchangeRateService.create(input),
    invalidate: [currencyKeys.rates.all],
    success: "saved",
  });
}
