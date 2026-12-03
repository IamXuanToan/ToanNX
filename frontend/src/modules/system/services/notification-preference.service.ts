import { apiClient } from "@/shares/lib/api/api-client";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  NotificationPreferenceInput,
  NotificationPreferences,
} from "../types/notification.types";

/** Service tùy chọn thông báo của chính mình (BE `notification_preference_service.py`). */
export const notificationPreferenceService = {
  /**
   * Đọc ma trận sự kiện và kênh của tài khoản hiện tại.
   *
   * @param signal - Tín hiệu hủy chờ từ React Query.
   * @returns Kênh khả dụng cùng cấu hình từng sự kiện.
   * @throws ApiError Khi API từ chối hoặc request lỗi/hết hạn.
   */
  async get(signal?: AbortSignal): Promise<NotificationPreferences> {
    return (
      await apiClient.get<NotificationPreferences>(SYSTEM_API_ENDPOINTS.notificationPreferences, {
        signal,
      })
    ).data;
  },

  /**
   * Lưu toàn bộ nháp trong một request; server kiểm quyền và nơi nhận thuộc tài khoản.
   *
   * @param items - Cấu hình kênh của các mã sự kiện được phép chỉnh.
   * @returns Ma trận đã lưu và chuẩn hóa ở server.
   * @throws ApiError Khi thiếu quyền, cấu hình không hợp lệ hoặc request lỗi/hết hạn.
   */
  async update(items: NotificationPreferenceInput[]): Promise<NotificationPreferences> {
    return (
      await apiClient.put<NotificationPreferences>(SYSTEM_API_ENDPOINTS.notificationPreferences, {
        items,
      })
    ).data;
  },
};
