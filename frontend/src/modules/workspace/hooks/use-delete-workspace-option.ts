"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";

/** Xóa danh mục chưa được dùng; backend trả 409 nếu cần thay thế. */
export function useDeleteWorkspaceOption() {
  return useResourceMutation<string, void>({
    mutationFn: (id) => workspaceOptionService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
    toastError: false,
  });
}
