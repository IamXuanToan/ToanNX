"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { telegramChatService } from "../services/telegram-chat.service";

/**
 * Quản lý thao tác ghi liên kết Telegram, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa nơi nhận.
 */
export function useDeleteTelegramChat() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `telegramChatService.remove` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => telegramChatService.remove(id),
    invalidate: [notificationKeys.all],
    success: "deleted",
  });
}
