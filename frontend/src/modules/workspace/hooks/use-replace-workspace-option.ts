"use client";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";

/**
 * Thay thế tham chiếu trong giới hạn request rồi xóa mềm danh mục nguồn.
 *
 * @returns Mutation nhận UUID nguồn/đích, trả số tham chiếu đã đổi và tải lại dữ liệu Workspace.
 */
export function useReplaceWorkspaceOption() {
  return useResourceMutation<{ id: string; replacementId: string }, number>({
    /**
     * Gửi hai UUID đã chọn.
     *
     * @param input - Danh mục nguồn và đích.
     * @param input.id - Khóa chính bản ghi cần thao tác.
     * @param input.replacementId - Khóa chính danh mục sẽ nhận các tham chiếu sau thao tác thay thế.
     * @returns Số tham chiếu đã thay.
     */
    mutationFn: ({ id, replacementId }) => workspaceOptionService.replace(id, replacementId),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
