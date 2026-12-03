"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { notificationService } from "../services/notification.service";
import type { NotificationScope } from "../types/notification.types";

/**
 * Quản lý thao tác ghi thông báo, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation đánh dấu đã đọc tất cả (theo tab).
 */
export function useMarkAllNotificationsRead() {
  return useResourceMutation<NotificationScope | undefined, unknown>({
    /**
     * Thực hiện `notificationService.markAllRead` cho thao tác ghi dữ liệu.
     *
     * @param scope - Phạm vi dữ liệu hoặc nhóm khóa cache hiện tại.
     * @returns Dữ liệu phản hồi của `notificationService.markAllRead`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    mutationFn: (scope) => notificationService.markAllRead(scope),
    invalidate: [notificationKeys.all],
    success: false,
  });
}
