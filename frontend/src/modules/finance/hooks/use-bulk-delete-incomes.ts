"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";

/**
 * Quản lý thao tác ghi khoản thu, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa nhiều giao dịch.
 */
export function useBulkDeleteIncomes() {
  return useResourceMutation<string[], number>({
    /**
     * Thực hiện `incomeService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `incomeService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (ids) => incomeService.bulkDelete(ids),
    invalidate: [financeKeys.all],
    success: "bulkDeleted",
  });
}
