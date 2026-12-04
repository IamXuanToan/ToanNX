import { apiClient } from "@/shares/lib/api/api-client";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type { PushDevice } from "../types/notification.types";

/** Service thiết bị nhận thông báo trình duyệt (BE `push_device_service.py`). */
export const pushDeviceService = {
  /**
   * Đọc thiết bị push đã đăng ký của người dùng hiện tại.
   *
   * @param signal - Tín hiệu hủy chờ kết quả của React Query.
   * @returns Danh sách thiết bị do backend cho phép xem.
   */
  async list(signal?: AbortSignal): Promise<PushDevice[]> {
    return (await apiClient.get<PushDevice[]>(SYSTEM_API_ENDPOINTS.pushDevices, { signal })).data;
  },

  /**
   * Đăng ký token cho tài khoản hiện tại và cập nhật nhãn thiết bị.
   *
   * @param fcmToken - Token do Firebase cấp cho trình duyệt, không ghi vào log.
   * @param deviceLabel - Nhãn hiển thị giúp người dùng nhận biết thiết bị.
   * @returns Thiết bị đã đăng ký với backend.
   */
  async register(fcmToken: string, deviceLabel: string): Promise<PushDevice> {
    return (
      await apiClient.post<PushDevice>(SYSTEM_API_ENDPOINTS.pushDevices, { fcmToken, deviceLabel })
    ).data;
  },

  /**
   * Gỡ token khỏi tài khoản hiện tại trước khi xóa đăng ký Firebase phía trình duyệt.
   *
   * @param fcmToken - Token được encode trong endpoint nội bộ, không ghi log.
   */
  async unregister(fcmToken: string): Promise<void> {
    await apiClient.delete(SYSTEM_API_ENDPOINTS.pushDevice(fcmToken));
  },
};
