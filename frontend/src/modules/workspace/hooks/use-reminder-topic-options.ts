"use client";

import { useQuery } from "@tanstack/react-query";
import { workspaceKeys } from "../constants/query-keys";
import { reminderTopicService } from "../services/reminder-topic.service";

/**
 * Lấy đủ chủ đề cho ô chọn và popup quản lý, không cắt mất dữ liệu sau trang đầu.
 *
 * @param enabled - Cho phép tải chủ đề khi có quyền đọc.
 * @returns Query toàn bộ chủ đề dùng chung theo quyền, giữ trạng thái lỗi và refetch cho caller.
 */
export function useReminderTopicOptions(enabled: boolean) {
  return useQuery({
    queryKey: workspaceKeys.reminderTopics.options(),
    /**
     * Tải đủ danh mục.
     *
     * @param context - Ngữ cảnh React Query với signal hủy chờ.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Toàn bộ chủ đề.
     */
    queryFn: ({ signal }) => reminderTopicService.listAll({}, signal),
    enabled,
  });
}
