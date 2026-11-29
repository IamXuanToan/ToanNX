"use client";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";

/** Thay thế toàn bộ tham chiếu trong giới hạn request rồi xóa danh mục cũ. */
export function useReplaceWorkspaceOption() {
  return useResourceMutation<{ id: string; replacementId: string }, number>({
    mutationFn: ({ id, replacementId }) => workspaceOptionService.replace(id, replacementId),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
