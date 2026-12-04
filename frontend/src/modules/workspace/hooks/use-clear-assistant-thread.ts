"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { assistantConfigService } from "../services/assistant-config.service";
import type { AssistantThreadClearResult } from "../types/assistant.types";

/**
 * Quản lý thao tác ghi Trợ lý AI, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa sạch lịch sử luồng chat Web duy nhất.
 */
export function useClearAssistantThread() {
  return useResourceMutation<void, AssistantThreadClearResult>({
    /**
     * Thực hiện `assistantConfigService.clearThread` cho thao tác ghi dữ liệu.
     *
     * @returns Dữ liệu phản hồi của `assistantConfigService.clearThread`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    mutationFn: () => assistantConfigService.clearThread(),
    invalidate: [workspaceKeys.assistantThreadRoot()],
    success: false,
  });
}
