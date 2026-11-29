"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { subscriptionProviderService } from "../services/subscription-provider.service";

/** Xóa danh mục chưa được dùng; backend trả 409 nếu cần thay thế. */
export function useDeleteSubscriptionProvider() {
  return useResourceMutation<string, void>({
    mutationFn: (id) => subscriptionProviderService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
    toastError: false,
  });
}
