"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { platformService } from "../services/platform.service";

/**
 * Quản lý thao tác ghi nền tảng thu nhập, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa nền tảng.
 */
export function useDeletePlatform() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `platformService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => platformService.delete(id),
    invalidate: [financeKeys.all],
    success: "deleted",
  });
}
