"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { reminderService } from "../services/reminder.service";
import type { Reminder, ReminderInput } from "../types/reminder.types";

/**
 * Lưu nhắc việc từ form; để form hiển thị lỗi theo trường thay vì toast lỗi chung.
 *
 * @param id - Có ID thì sửa, không thì tạo mới.
 * @returns Mutation lưu dữ liệu, báo thành công và làm mới cache workspace.
 */
export function useSaveReminder(id?: string) {
  return useResourceMutation<Partial<ReminderInput> & { isCompleted?: boolean }, Reminder>({
    /**
     * Gửi dữ liệu tạo hoặc sửa.
     *
     * @param input - Các field form đã validate.
     * @returns Nhắc việc sau lưu.
     */
    mutationFn: (input) =>
      id ? reminderService.update(id, input) : reminderService.create(input as ReminderInput),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
