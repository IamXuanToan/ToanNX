"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";

/**
 * Quản lý thao tác ghi khoản thu, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation tính lại khấu trừ theo lịch sử hiện tại.
 */
export function useRecalculateIncomeTax() {
  return useResourceMutation<{ ids: string[]; resetManual?: boolean }, number>({
    /**
     * Thực hiện `incomeService.recalculateTax` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `resetManual`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.resetManual - Cờ đặt lại giá trị nhập tay theo kết quả tự động.
     * @returns Dữ liệu phản hồi của `incomeService.recalculateTax`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ ids, resetManual }) => incomeService.recalculateTax(ids, resetManual),
    invalidate: [financeKeys.all],
    success: "bulkUpdated",
  });
}
