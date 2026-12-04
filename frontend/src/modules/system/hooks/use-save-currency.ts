"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { currencyKeys } from "../constants/query-keys";
import { currencyService } from "../services/currency.service";
import type { Currency, CurrencyInput } from "../types/currency.types";

/**
 * Quản lý thao tác ghi tiền tệ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation lưu tiền tệ.
 */
export function useSaveCurrency() {
  return useResourceMutation<{ id?: string; input: CurrencyInput }, Currency>({
    /**
     * Thực hiện `currencyService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `input`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `currencyService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: ({ id, input }) =>
      id ? currencyService.update(id, input) : currencyService.create(input),
    invalidate: [currencyKeys.currencies.all],
    success: "saved",
  });
}
