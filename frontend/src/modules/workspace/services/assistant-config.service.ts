import { apiClient } from "@/shares/lib/api/api-client";

import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  AssistantBotProfile,
  AssistantConfig,
  AssistantConfigUpdateInput,
  AssistantThread,
  AssistantThreadClearResult,
} from "../types/assistant.types";

/** Service Cấu hình Chatbot AI (Admin) & Luồng chat Web 1-cửa (`assistant_config_view.py`, `assistant_thread_view.py`). */
export const assistantConfigService = {
  /**
   * Lấy dữ liệu một bản ghi theo định danh.
   *
   * @param signal - Tín hiệu hủy request.
   * @returns Cấu hình Chatbot cho quản trị viên.
   */
  async get(signal?: AbortSignal): Promise<AssistantConfig> {
    return (
      await apiClient.get<AssistantConfig>(WORKSPACE_API_ENDPOINTS.assistantConfig, { signal })
    ).data;
  },

  /**
   * Cập nhật dữ liệu bản ghi theo định danh.
   *
   * @param input - Các trường cấu hình cần cập nhật.
   * @returns Cấu hình sau khi lưu.
   */
  async update(input: AssistantConfigUpdateInput): Promise<AssistantConfig> {
    return (await apiClient.patch<AssistantConfig>(WORKSPACE_API_ENDPOINTS.assistantConfig, input))
      .data;
  },

  /**
   * Thực hiện thao tác `getBotProfile` trên API cấu hình Trợ lý AI, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param signal - Tín hiệu hủy request.
   * @returns Thông tin bot được phép hiển thị ở Portal.
   */
  async getBotProfile(signal?: AbortSignal): Promise<AssistantBotProfile> {
    return (
      await apiClient.get<AssistantBotProfile>(WORKSPACE_API_ENDPOINTS.assistantBotProfile, {
        signal,
      })
    ).data;
  },

  /**
   * Đọc một trang tin nhắn của phiên chat cá nhân.
   *
   * @param params - Số trang và số tin nhắn mỗi trang.
   * @param signal - Tín hiệu hủy request.
   * @param params.page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
   * @param params.pageSize - Số bản ghi trên một trang.
   * @returns Trang tin nhắn và thông tin phân trang.
   */
  async getThread(
    params: { page?: number; pageSize?: number } = {},
    signal?: AbortSignal,
  ): Promise<AssistantThread> {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.pageSize) query.set("page_size", String(params.pageSize));
    const qs = query.toString();
    const path = qs
      ? `${WORKSPACE_API_ENDPOINTS.assistantThread}?${qs}`
      : WORKSPACE_API_ENDPOINTS.assistantThread;
    return (
      await apiClient.get<AssistantThread>(path, {
        signal,
        opaqueKeys: ["toolCalls"],
      })
    ).data;
  },

  /**
   * Thực hiện thao tác `clearThread` trên API cấu hình Trợ lý AI, chuyển tiếp dữ liệu và signal của caller.
   *
   * @returns Kết quả xóa luồng chat hiện tại của người dùng đang đăng nhập.
   */
  async clearThread(): Promise<AssistantThreadClearResult> {
    return (
      await apiClient.delete<AssistantThreadClearResult>(WORKSPACE_API_ENDPOINTS.assistantThread)
    ).data;
  },
};
