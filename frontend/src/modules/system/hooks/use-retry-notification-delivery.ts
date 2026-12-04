"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { notificationDeliveryService } from "../services/notification-delivery.service";

/**
 * Quản lý thao tác ghi nhật ký gửi thông báo, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation gửi lại.
 */
export function useRetryNotificationDelivery() {
  return useResourceMutation<string, unknown>({
    /**
     * Thực hiện `notificationDeliveryService.retry` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @returns Dữ liệu phản hồi của `notificationDeliveryService.retry`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    mutationFn: (id) => notificationDeliveryService.retry(id),
    invalidate: [notificationKeys.all],
    success: "saved",
  });
}
