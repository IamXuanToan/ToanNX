"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { notificationDeliveryService } from "../services/notification-delivery.service";

/**
 * Quản lý thao tác ghi nhật ký gửi thông báo, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa một lần gửi thông báo (xóa mềm).
 */
export function useDeleteNotificationDelivery() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `notificationDeliveryService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => notificationDeliveryService.delete(id),
    invalidate: [notificationKeys.all],
    success: "deleted",
  });
}
