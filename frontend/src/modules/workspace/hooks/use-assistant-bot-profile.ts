"use client";

import { useQuery } from "@tanstack/react-query";

import { workspaceKeys } from "../constants/query-keys";
import { assistantConfigService } from "../services/assistant-config.service";

/**
 * Lấy thông tin nhận diện Bot AI tối giản (Avatar, Tên, Model) cho nút tròn Portal.
 *
 * @param enabled - Chỉ gọi API khi user có quyền chat Trợ lý AI.
 * @returns Query `AssistantBotProfile`.
 */
export function useAssistantBotProfile(enabled = true) {
  return useQuery({
    queryKey: workspaceKeys.assistantBotProfile(),
    /**
     * Thực hiện `assistantConfigService.getBotProfile` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `assistantConfigService.getBotProfile`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    queryFn: ({ signal }) => assistantConfigService.getBotProfile(signal),
    enabled,
  });
}
