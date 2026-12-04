"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { subscriptionService } from "../services/subscription.service";

/**
 * Quản lý thao tác ghi gói định kỳ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mềm một Dịch vụ định kỳ.
 */
export function useDeleteSubscription() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `subscriptionService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => subscriptionService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
  });
}
