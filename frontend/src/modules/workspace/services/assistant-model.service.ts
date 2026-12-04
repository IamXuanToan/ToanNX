import { apiClient } from "@/shares/lib/api/api-client";
import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  AssistantModelConfig,
  AssistantModelConfigInput,
} from "../types/assistant-model.types";

/** API danh mục model, chỉ Admin có quyền cấu hình chatbot được sử dụng. */
export const assistantModelService = {
  /**
   * Đọc cấu hình đã lưu, không tự đồng bộ nhà cung cấp.
   * @param signal - Tín hiệu hủy do React Query cấp.
   * @returns Catalog và thứ tự model hiện tại.
   */
  async get(signal?: AbortSignal): Promise<AssistantModelConfig> {
    return (
      await apiClient.get<AssistantModelConfig>(WORKSPACE_API_ENDPOINTS.assistantModels, { signal })
    ).data;
  },
  /**
   * Đồng bộ danh mục từ nhà cung cấp qua backend.
   * @returns Catalog mới, giữ lựa chọn chính/dự phòng đã lưu.
   */
  async sync(): Promise<AssistantModelConfig> {
    return (await apiClient.post<AssistantModelConfig>(WORKSPACE_API_ENDPOINTS.assistantModels, {}))
      .data;
  },
  /**
   * Lưu model chính và các model dự phòng theo thứ tự.
   * @param input - Chuỗi model và giới hạn miễn phí.
   * @returns Cấu hình sau khi backend xác thực và lưu.
   */
  async update(input: AssistantModelConfigInput): Promise<AssistantModelConfig> {
    return (
      await apiClient.patch<AssistantModelConfig>(WORKSPACE_API_ENDPOINTS.assistantModels, input)
    ).data;
  },
};
