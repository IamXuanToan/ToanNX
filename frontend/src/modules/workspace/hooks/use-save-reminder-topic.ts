"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { reminderTopicService } from "../services/reminder-topic.service";
import type { ReminderTopic, ReminderTopicInput } from "../types/reminder-topic.types";

/**
 * Lưu chủ đề dùng chung và làm mới danh mục cùng Nhắc việc liên quan.
 *
 * @param id - UUID để sửa, bỏ trống khi thêm.
 * @returns Mutation báo thành công một lần; lỗi do editor hiển thị tại dòng.
 */
export function useSaveReminderTopic(id?: string) {
  return useResourceMutation<Partial<ReminderTopicInput>, ReminderTopic>({
    /**
     * Gửi đúng action theo UUID.
     *
     * @param input - Nháp tên/màu/thứ tự theo API.
     * @returns Chủ đề API đã lưu.
     */
    mutationFn: (input) =>
      id
        ? reminderTopicService.update(id, input)
        : reminderTopicService.create(input as ReminderTopicInput),
    invalidate: [workspaceKeys.reminderTopics.all, workspaceKeys.reminders.all],
    toastError: false,
  });
}
