"use client";

import { useQuery } from "@tanstack/react-query";

import { workspaceKeys } from "../constants/query-keys";
import { assistantConfigService } from "../services/assistant-config.service";

/**
 * Lấy trọn bộ cấu hình Chatbot AI dùng chung trên màn Admin.
 *
 * @param enabled - Bật truy vấn khi user có quyền `workspace.assistant_config.read`.
 * @returns Query `AssistantConfig`.
 */
export function useAssistantConfig(enabled = true) {
  return useQuery({
    queryKey: workspaceKeys.assistantConfig(),
    /**
     * Thực hiện `assistantConfigService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `assistantConfigService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => assistantConfigService.get(signal),
    enabled,
  });
}
