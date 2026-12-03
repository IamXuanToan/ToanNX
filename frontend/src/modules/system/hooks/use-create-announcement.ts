"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { announcementService } from "../services/announcement.service";
import type { SystemAnnouncement, SystemAnnouncementInput } from "../types/notification.types";

/**
 * Quản lý thao tác ghi thông báo chung, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation gửi thông báo hệ thống.
 */
export function useCreateAnnouncement() {
  return useResourceMutation<SystemAnnouncementInput, SystemAnnouncement>({
    /**
     * Thực hiện `announcementService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `announcementService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (input) => announcementService.create(input),
    invalidate: [notificationKeys.all],
    success: "saved",
  });
}
