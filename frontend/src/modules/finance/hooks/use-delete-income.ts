"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";

/**
 * Quản lý thao tác ghi khoản thu, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa giao dịch.
 */
export function useDeleteIncome() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `incomeService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => incomeService.delete(id),
    invalidate: [financeKeys.all],
    success: "deleted",
  });
}
