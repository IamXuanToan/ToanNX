"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { classificationRuleService } from "../services/classification-rule.service";

/**
 * Quản lý thao tác ghi quy tắc phân loại thu nhập, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa quy tắc.
 */
export function useDeleteClassificationRule() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `classificationRuleService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => classificationRuleService.delete(id),
    invalidate: [financeKeys.all],
    success: "deleted",
  });
}
