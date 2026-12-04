"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { vaultItemService } from "../services/vault-item.service";

/**
 * Quản lý thao tác ghi mục két sắt, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mềm một mục Két sắt.
 */
export function useDeleteVaultItem() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `vaultItemService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => vaultItemService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
  });
}
