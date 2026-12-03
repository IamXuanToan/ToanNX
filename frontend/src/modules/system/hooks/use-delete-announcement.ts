"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { announcementService } from "../services/announcement.service";

/**
 * Quản lý thao tác ghi thông báo chung, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation thu hồi thông báo hệ thống.
 */
export function useDeleteAnnouncement() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `announcementService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => announcementService.delete(id),
    invalidate: [notificationKeys.all],
    success: "deleted",
  });
}
