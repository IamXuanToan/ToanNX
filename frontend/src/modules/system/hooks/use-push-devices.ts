"use client";

import { useQuery } from "@tanstack/react-query";

import { notificationKeys } from "../constants/query-keys";
import { pushDeviceService } from "../services/push-device.service";

/**
 * Đọc danh sách thiết bị của người dùng qua React Query, giữ quyền bật/tắt query cho caller.
 *
 * @param enabled - Có quyền và cần tải thiết bị; mặc định bật.
 * @returns Query chứa thiết bị, trạng thái tải/lỗi và thao tác thử lại.
 */
export function usePushDevices(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.devices(),
    /**
     * Chuyển tín hiệu hủy query xuống service HTTP.
     *
     * @param context - Ngữ cảnh query chứa signal của lượt tải.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Danh sách thiết bị được API cho phép xem.
     */
    queryFn: ({ signal }) => pushDeviceService.list(signal),
    enabled,
  });
}
