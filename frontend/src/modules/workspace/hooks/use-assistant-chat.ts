"use client";

import { useQueryClient } from "@tanstack/react-query";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { assistantService } from "../services/assistant.service";
import type { AssistantChatInput, AssistantChatResult } from "../types/assistant.types";

/**
 * Quản lý thao tác ghi Trợ lý AI, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation gửi tin nhắn / slash command tới Trợ lý AI.
 */
export function useAssistantChat() {
  const queryClient = useQueryClient();

  return useResourceMutation<AssistantChatInput, AssistantChatResult>({
    /**
     * Thực hiện `assistantService.chat` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `assistantService.chat`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input) => assistantService.chat(input),
    invalidate: [workspaceKeys.assistantThreadRoot()],
    success: false,
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     *
     * @param result - Kết quả xử lý cần chuyển đổi hoặc hiển thị.
     */
    onSuccess: (result) => {
      if (result.containsPrivateData) {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: workspaceKeys.reminders.all }),
          queryClient.invalidateQueries({ queryKey: workspaceKeys.dashboardSummaryRoot() }),
          queryClient.invalidateQueries({ queryKey: workspaceKeys.calendarRoot() }),
        ]);
      }
    },
  });
}
