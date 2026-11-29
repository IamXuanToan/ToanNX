"use client";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { subscriptionProviderService } from "../services/subscription-provider.service";

/** Thay thế toàn bộ tham chiếu trong giới hạn request rồi xóa danh mục cũ. */
export function useReplaceSubscriptionProvider() {
  return useResourceMutation<{ id: string; replacementId: string }, number>({
    mutationFn: ({ id, replacementId }) => subscriptionProviderService.replace(id, replacementId),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
