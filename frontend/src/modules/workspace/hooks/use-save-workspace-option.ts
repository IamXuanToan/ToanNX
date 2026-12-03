"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";
import type {
  WorkspaceOption,
  WorkspaceOptionInput,
  WorkspaceOptionPatch,
} from "../types/workspace-option.types";

/**
 * Ghi danh mục, chỉ invalidate trong module liên quan.
 *
 * @returns Trạng thái và các thao tác danh mục cá nhân, gồm `data`, `variables`, `error`, `isError`,
 * `isIdle`, `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`,
 * `failureReason`, `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useSaveWorkspaceOption() {
  return useResourceMutation<
    { id?: string; input: WorkspaceOptionInput | WorkspaceOptionPatch },
    WorkspaceOption
  >({
    /**
     * Thực hiện `workspaceOptionService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `input`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `workspaceOptionService.update`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ id, input }) =>
      id
        ? workspaceOptionService.update(id, input)
        : workspaceOptionService.create(input as WorkspaceOptionInput),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
