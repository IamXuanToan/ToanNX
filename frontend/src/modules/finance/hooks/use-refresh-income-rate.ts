"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";
import type { Income } from "../types/income.types";

/**
 * Quản lý thao tác ghi khoản thu, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation lấy lại tỷ giá.
 */
export function useRefreshIncomeRate() {
  return useResourceMutation<string, Income>({
    /**
     * Thực hiện `incomeService.refreshRate` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @returns Dữ liệu phản hồi của `incomeService.refreshRate`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (id) => incomeService.refreshRate(id),
    invalidate: [financeKeys.all],
    success: "saved",
  });
}
