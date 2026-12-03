import { apiClient } from "@/shares/lib/api/api-client";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  TelegramChat,
  TelegramTestStatus,
  TelegramGroupReplyMode,
  TelegramRegistration,
} from "../types/notification.types";

/** Service nơi nhận Telegram của chính mình (BE `telegram_chat_service.py`). */
export const telegramChatService = {
  /**
   * Lấy danh sách bản ghi theo bộ lọc hiện tại.
   *
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa các chat Telegram của chính tài khoản từ API với mine=true.
   */
  async list(signal?: AbortSignal): Promise<TelegramChat[]> {
    return (
      await apiClient.get<TelegramChat[]>(SYSTEM_API_ENDPOINTS.telegramChats, {
        signal,
        query: { mine: true },
      })
    ).data;
  },

  /**
   * Thực hiện thao tác `register` trên API liên kết Telegram, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param kind - Loại tài nguyên hoặc biến thể hiển thị.
   * @returns Promise chứa chat chờ đăng ký, mã xác minh và liên kết dùng để hoàn tất kết nối.
   */
  async register(kind: "group" | "private"): Promise<TelegramRegistration> {
    return (
      await apiClient.post<TelegramRegistration>(SYSTEM_API_ENDPOINTS.telegramRegister, { kind })
    ).data;
  },

  /**
   * Thực hiện thao tác `action` trên API liên kết Telegram, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param action - Mã thao tác cần thực hiện hoặc hiển thị.
   * @param idempotencyKey - Khóa chống thực hiện lặp của request hiện tại.
   * @returns Promise chứa chat Telegram sau thao tác verify hoặc yêu cầu gửi thử test, kèm thông tin lượt gửi nếu có.
   */
  async action(
    id: string,
    action: "verify" | "test",
    idempotencyKey?: string,
  ): Promise<TelegramChat> {
    return (
      await apiClient.post<TelegramChat>(
        SYSTEM_API_ENDPOINTS.telegramChatAction(id, action),
        idempotencyKey ? { idempotencyKey } : undefined,
      )
    ).data;
  },

  /**
   * Thực hiện thao tác `testStatus` trên API liên kết Telegram, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param deliveryId - Khóa chính `deliveryId` dùng để định vị bản ghi liên quan.
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa deliveryId, trạng thái lượt gửi thử và lastErrorCode nếu có.
   */
  async testStatus(
    id: string,
    deliveryId: string,
    signal?: AbortSignal,
  ): Promise<TelegramTestStatus> {
    return (
      await apiClient.get<TelegramTestStatus>(
        SYSTEM_API_ENDPOINTS.telegramChatAction(id, "test-status"),
        { query: { deliveryId }, signal },
      )
    ).data;
  },

  /**
   * Cập nhật dữ liệu bản ghi theo định danh.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param payload - Payload đã chuẩn bị cho request hoặc callback.
   * @param payload.isActive - Trạng thái kích hoạt mới cần áp dụng.
   * @param payload.groupReplyMode - Chế độ phản hồi trong nhóm Telegram.
   * @returns Promise chứa chat Telegram sau khi cập nhật trạng thái bật/tắt hoặc chế độ phản hồi nhóm.
   */
  async update(
    id: string,
    payload: { isActive?: boolean; groupReplyMode?: TelegramGroupReplyMode },
  ): Promise<TelegramChat> {
    return (
      await apiClient.patch<TelegramChat>(`${SYSTEM_API_ENDPOINTS.telegramChats}/${id}`, payload)
    ).data;
  },

  /**
   * Cập nhật trạng thái kích hoạt của bản ghi.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
   * @returns Promise chứa chat Telegram sau khi đổi isActive.
   */
  async setActive(id: string, isActive: boolean): Promise<TelegramChat> {
    return telegramChatService.update(id, { isActive });
  },

  /**
   * Xóa liên kết chat Telegram qua API theo ID được cung cấp.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   */
  async remove(id: string): Promise<void> {
    await apiClient.delete(`${SYSTEM_API_ENDPOINTS.telegramChats}/${id}`);
  },
};
