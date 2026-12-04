"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { notificationService } from "../services/notification.service";

/**
 * Quản lý thao tác ghi thông báo, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation đánh dấu đã đọc.
 */
export function useMarkNotificationRead() {
  return useResourceMutation<string, unknown>({
    /**
     * Thực hiện `notificationService.markRead` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @returns Dữ liệu phản hồi của `notificationService.markRead`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (id) => notificationService.markRead(id),
    invalidate: [notificationKeys.all],
    success: false,
  });
}
