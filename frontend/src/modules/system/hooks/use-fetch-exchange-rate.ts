"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { currencyKeys } from "../constants/query-keys";
import { exchangeRateService } from "../services/exchange-rate.service";
import type { ExchangeRate } from "../types/currency.types";

/**
 * Quản lý thao tác ghi tỷ giá, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation lấy lại tỷ giá từ Vietcombank.
 */
export function useFetchExchangeRate() {
  return useResourceMutation<{ currencyId: string; date: string }, ExchangeRate>({
    /**
     * Thực hiện `exchangeRateService.fetch` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `currencyId`, `date`.
     * @param options.currencyId - Khóa chính tiền tệ liên quan.
     * @param options.date - Ngày hoặc mốc thời gian cần xử lý.
     * @returns Dữ liệu phản hồi của `exchangeRateService.fetch`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ currencyId, date }) => exchangeRateService.fetch(currencyId, date),
    invalidate: [currencyKeys.rates.all],
    success: "saved",
  });
}
