"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { notificationService } from "../services/notification.service";

/**
 * Quản lý thao tác ghi thông báo, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation ẩn thông báo.
 */
export function useHideNotification() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `notificationService.hide` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => notificationService.hide(id),
    invalidate: [notificationKeys.all],
    success: false,
  });
}
