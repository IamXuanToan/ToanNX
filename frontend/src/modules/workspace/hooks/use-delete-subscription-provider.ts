"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { subscriptionProviderService } from "../services/subscription-provider.service";

/**
 * Xóa danh mục chưa được dùng; backend trả 409 nếu cần thay thế.
 *
 * @returns Trạng thái và các thao tác nhà cung cấp gói định kỳ, gồm `data`, `variables`, `error`,
 * `isError`, `isIdle`, `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`,
 * `failureReason`, `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useDeleteSubscriptionProvider() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `subscriptionProviderService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => subscriptionProviderService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
    toastError: false,
  });
}
