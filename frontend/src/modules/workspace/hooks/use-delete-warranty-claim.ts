"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { assetWarrantyClaimService } from "../services/asset-warranty-claim.service";

/**
 * Quản lý thao tác ghi `delete-warranty-claim`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mềm một Phiếu bảo hành / sửa chữa.
 */
export function useDeleteWarrantyClaim() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `assetWarrantyClaimService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => assetWarrantyClaimService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
  });
}
