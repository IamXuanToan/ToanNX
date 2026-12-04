"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { notificationPreferenceService } from "../services/notification-preference.service";
import type { NotificationPreferenceInput } from "../types/notification.types";

/**
 * Lưu tùy chọn cá nhân, làm mới cache thông báo và dùng một toast của mutation chung.
 *
 * @returns Mutation có trạng thái pending/lỗi để form khóa thao tác và giữ nháp khi thất bại.
 */
export function useSaveNotificationPreferences() {
  return useResourceMutation<NotificationPreferenceInput[], unknown>({
    /**
     * Gửi cấu hình cá nhân.
     *
     * @param items - Toàn bộ nháp theo mã sự kiện.
     * @returns Ma trận server đã lưu.
     */
    mutationFn: (items) => notificationPreferenceService.update(items),
    invalidate: [notificationKeys.all],
    success: "saved",
  });
}
