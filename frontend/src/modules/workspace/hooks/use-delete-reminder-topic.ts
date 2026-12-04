"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { reminderTopicService } from "../services/reminder-topic.service";

/**
 * Xóa chủ đề dùng chung theo quyền và làm mới danh mục/Nhắc việc.
 *
 * @returns Mutation phát toast kết quả một lần, editor giữ xác nhận khi lỗi.
 */
export function useDeleteReminderTopic() {
  return useResourceMutation<string, void>({
    /**
     * Xóa đúng chủ đề.
     *
     * @param id - UUID được xác nhận.
     * @returns Promise của request DELETE.
     */
    mutationFn: (id) => reminderTopicService.delete(id),
    invalidate: [workspaceKeys.reminderTopics.all, workspaceKeys.reminders.all],
    success: "deleted",
  });
}
