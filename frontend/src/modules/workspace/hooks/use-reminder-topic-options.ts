"use client";

import { useQuery } from "@tanstack/react-query";
import { workspaceKeys } from "../constants/query-keys";
import { reminderTopicService } from "../services/reminder-topic.service";

/**
 * Lấy đủ chủ đề cho ô chọn và popup quản lý, không cắt mất dữ liệu sau trang đầu.
 *
 * @param enabled - Cho phép tải chủ đề khi có quyền đọc.
 * @returns Query toàn bộ chủ đề hệ thống và chủ đề được phép dùng.
 */
export function useReminderTopicOptions(enabled: boolean) {
  return useQuery({
    queryKey: workspaceKeys.reminderTopics.options(),
    queryFn: ({ signal }) => reminderTopicService.listAll({}, signal),
    enabled,
  });
}
