"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";

/**
 * Xóa danh mục chưa được dùng; backend trả 409 nếu cần thay thế.
 *
 * @returns Trạng thái và các thao tác danh mục cá nhân, gồm `data`, `variables`, `error`, `isError`,
 * `isIdle`, `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`,
 * `failureReason`, `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useDeleteWorkspaceOption() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `workspaceOptionService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => workspaceOptionService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
    toastError: false,
  });
}
