"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { reminderService } from "../services/reminder.service";

/**
 * Quản lý thao tác ghi nhắc việc, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mềm một Nhắc việc.
 */
export function useDeleteReminder() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `reminderService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => reminderService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
  });
}
