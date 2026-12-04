"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { reminderService } from "../services/reminder.service";
import type { Reminder } from "../types/reminder.types";

/**
 * Đổi trạng thái nhắc việc từ Lịch qua mutation chung, báo lỗi và làm mới dữ liệu workspace.
 *
 * @returns Mutation nhận ID và trạng thái hiện tại; dùng mutate để React Query xử lý rejection.
 */
export function useToggleReminderCompletion() {
  return useResourceMutation<{ id: string; currentCompleted: boolean }, Reminder>({
    /**
     * Lưu trạng thái ngược với trạng thái hiện tại đã hiển thị.
     *
     * @param variables - ID nhắc việc và cờ hoàn thành trước khi bấm.
     * @param variables.id - Khóa chính bản ghi cần thao tác.
     * @param variables.currentCompleted - Trạng thái hoàn thành hiện tại trước thao tác cập nhật.
     * @returns Nhắc việc do API trả sau cập nhật.
     */
    mutationFn: ({ id, currentCompleted }) =>
      reminderService.update(id, { isCompleted: !currentCompleted }),
    invalidate: [workspaceKeys.all],
  });
}
