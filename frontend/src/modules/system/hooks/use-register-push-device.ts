"use client";

import { useQueryClient } from "@tanstack/react-query";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { createCancelledError } from "@/shares/lib/api/safe-fetch";

import { authKeys, notificationKeys } from "../constants/query-keys";
import { pushDeviceService } from "../services/push-device.service";
import type { CurrentUser } from "../types/auth.types";
import type { PushDevice } from "../types/notification.types";

// Hai instance cũ/mới trong cùng tab phải gửi theo thứ tự: đăng ký muộn của A không ghi đè B.
let registrationQueue: Promise<void> = Promise.resolve();
// Chuông và thẻ cài đặt cùng mount: gộp cả API và refetch của cùng chủ/token/nhãn.
const registrationsInFlight = new Map<string, Promise<PushDevice>>();

/**
 * Gắn thiết bị vào tài khoản hiện tại, tuần tự giữa các lần mount và bỏ công việc của phiên cũ.
 *
 * @returns Mutation nội bộ không toast; thẻ hiển thị lỗi và thao tác thử lại, không rò rejection từ sự kiện.
 */
export function useRegisterPushDevice() {
  const queryClient = useQueryClient();
  return useResourceMutation({
    /**
     * Chờ lượt ghi trước rồi kiểm chủ phiên trước và sau API.
     *
     * @param input - ID chủ phiên đã chốt, token Firebase và nhãn thiết bị; ID không gửi lên endpoint.
     * @param input.ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
     * @param input.fcmToken - Token đăng ký thiết bị FCM dùng để nhận Web Push.
     * @param input.deviceLabel - Nhãn thiết bị để người dùng nhận diện nơi nhận thông báo.
     * @returns Thiết bị đã đăng ký cho đúng tài khoản hiện tại.
     * @throws ApiError Khi API lỗi hoặc tài khoản đổi trong lúc chờ.
     */
    mutationFn: (input: { ownerId: string; fcmToken: string; deviceLabel: string }) => {
      const key = JSON.stringify([input.ownerId, input.fcmToken, input.deviceLabel]);
      const existing = registrationsInFlight.get(key);
      if (existing) return existing;
      const pending = registrationQueue.then(async () => {
        if (queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id !== input.ownerId)
          throw createCancelledError();
        const device = await pushDeviceService.register(input.fcmToken, input.deviceLabel);
        if (queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id !== input.ownerId)
          throw createCancelledError();
        // Invalidate thuộc cùng single-flight để hai caller không hủy/refetch trùng danh sách.
        await queryClient.invalidateQueries({ queryKey: notificationKeys.devices() });
        if (queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id !== input.ownerId)
          throw createCancelledError();
        return device;
      });
      registrationsInFlight.set(key, pending);
      // Nhận cả rejection để không rò promise và lượt kế tiếp vẫn chạy được khi lượt trước lỗi.
      registrationQueue = pending.then(
        () => undefined,
        () => undefined,
      );
      void pending.then(
        () => registrationsInFlight.delete(key),
        () => registrationsInFlight.delete(key),
      );
      return pending;
    },
    invalidate: [],
    success: false,
    toastError: false,
  });
}
