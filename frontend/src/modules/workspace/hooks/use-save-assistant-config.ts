"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { assistantConfigService } from "../services/assistant-config.service";
import type { AssistantConfig, AssistantConfigUpdateInput } from "../types/assistant.types";

/**
 * Quản lý thao tác ghi cấu hình Trợ lý AI, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation lưu cấu hình Chatbot AI trên màn Admin.
 */
export function useSaveAssistantConfig() {
  return useResourceMutation<AssistantConfigUpdateInput, AssistantConfig>({
    /**
     * Thực hiện `assistantConfigService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `assistantConfigService.update`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (input) => assistantConfigService.update(input),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
