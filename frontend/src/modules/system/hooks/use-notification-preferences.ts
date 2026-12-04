"use client";

import { useQuery } from "@tanstack/react-query";

import { notificationKeys } from "../constants/query-keys";
import { notificationPreferenceService } from "../services/notification-preference.service";

/**
 * Tải ma trận thông báo cá nhân qua React Query và truyền tín hiệu hủy xuống service.
 *
 * @param enabled - Có quyền tải dữ liệu; mặc định true.
 * @returns Query chứa kênh khả dụng, metadata sự kiện và tùy chọn đã lưu.
 */
export function useNotificationPreferences(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.preferences(),
    /**
     * Tải cấu hình cá nhân.
     *
     * @param context - Ngữ cảnh React Query với signal riêng.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Ma trận từ API.
     */
    queryFn: ({ signal }) => notificationPreferenceService.get(signal),
    enabled,
  });
}
