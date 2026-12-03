"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { assetService } from "../services/asset.service";

/**
 * Quản lý thao tác ghi thiết bị, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mềm một Thiết bị cá nhân.
 */
export function useDeleteAsset() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `assetService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => assetService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
  });
}
