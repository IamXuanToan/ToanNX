import { apiClient } from "@/shares/lib/api/api-client";
import { toPaginated } from "@/shares/lib/api/to-paginated";
import type { Paginated } from "@/shares/types/api.types";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type { AppNotification, NotificationScope, UnreadCount } from "../types/notification.types";

/** Service chuông thông báo (BE `system/services/notification_service.py`). */
export const notificationService = {
  /**
   * Lấy danh sách bản ghi theo bộ lọc hiện tại.
   *
   * @param scope - Phạm vi dữ liệu hoặc nhóm khóa cache hiện tại.
   * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa items thông báo và metadata phân trang trong scope, mỗi trang yêu cầu tối đa 20 bản ghi.
   */
  async list(
    scope: NotificationScope,
    page: number,
    signal?: AbortSignal,
  ): Promise<Paginated<AppNotification>> {
    return toPaginated(
      await apiClient.get<AppNotification[]>(SYSTEM_API_ENDPOINTS.notifications, {
        query: { scope, page, pageSize: 20 },
        signal,
      }),
    );
  },

  /**
   * Thực hiện thao tác `unreadCount` trên API thông báo, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa số thông báo chưa đọc theo hai phạm vi personal và system.
   */
  async unreadCount(signal?: AbortSignal): Promise<UnreadCount> {
    return (
      await apiClient.get<UnreadCount>(SYSTEM_API_ENDPOINTS.notificationUnreadCount, { signal })
    ).data;
  },

  /**
   * Thực hiện thao tác `markRead` trên API thông báo, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Promise chứa bản ghi thông báo sau khi đánh dấu đã đọc.
   */
  async markRead(id: string): Promise<AppNotification> {
    return (await apiClient.post<AppNotification>(SYSTEM_API_ENDPOINTS.notificationRead(id))).data;
  },

  /**
   * Đánh dấu các thông báo trong phạm vi hiện tại là đã đọc.
   *
   * @param scope - Phạm vi dữ liệu hoặc nhóm khóa cache hiện tại.
   * @returns Promise chứa số thông báo chưa đọc theo personal/system sau khi đánh dấu hàng loạt.
   */
  async markAllRead(scope?: NotificationScope): Promise<UnreadCount> {
    return (
      await apiClient.post<UnreadCount>(
        SYSTEM_API_ENDPOINTS.notificationReadAll,
        scope ? { scope } : {},
      )
    ).data;
  },

  /**
   * Ẩn thông báo hoặc phần tử hiện tại theo thao tác người dùng.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   */
  async hide(id: string): Promise<void> {
    await apiClient.delete(SYSTEM_API_ENDPOINTS.notification(id));
  },
};
