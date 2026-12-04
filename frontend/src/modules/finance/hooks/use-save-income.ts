"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";
import type { Income, IncomeInput } from "../types/income.types";

/**
 * Quản lý thao tác ghi khoản thu, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Có id thì sửa, không thì tạo.
 * @returns Mutation lưu giao dịch (form tự báo lỗi theo field).
 */
export function useSaveIncome(id?: string) {
  return useResourceMutation<IncomeInput, Income>({
    /**
     * Thực hiện `incomeService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `incomeService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input) => (id ? incomeService.update(id, input) : incomeService.create(input)),
    invalidate: [financeKeys.all],
    toastError: false,
  });
}
