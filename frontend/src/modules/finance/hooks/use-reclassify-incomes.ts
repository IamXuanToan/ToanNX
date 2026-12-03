"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";

/**
 * Nhận diện lại nhóm thu nhập rồi làm mới dữ liệu tài chính liên quan.
 *
 * @returns Mutation nhận danh sách ID cần nhận diện.
 */
export function useReclassifyIncomes() {
  return useResourceMutation<string[], number>({
    /**
     * Gửi yêu cầu nhận diện lại.
     *
     * @param ids - Các thu nhập được chọn.
     * @returns Số thu nhập thay đổi.
     */
    mutationFn: (ids) => incomeService.reclassify(ids),
    invalidate: [financeKeys.all],
    success: "bulkUpdated",
  });
}
