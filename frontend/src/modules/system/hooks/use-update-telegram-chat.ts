"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { telegramChatService } from "../services/telegram-chat.service";
import type { TelegramChat, TelegramGroupReplyMode } from "../types/notification.types";

/**
 * Quản lý thao tác ghi liên kết Telegram, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation cập nhật trạng thái hoặc chế độ trả lời nhóm Telegram.
 */
export function useUpdateTelegramChat() {
  return useResourceMutation<
    { id: string; isActive?: boolean; groupReplyMode?: TelegramGroupReplyMode },
    TelegramChat
  >({
    /**
     * Thực hiện `telegramChatService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `payload`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @returns Dữ liệu phản hồi của `telegramChatService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ id, ...payload }) => telegramChatService.update(id, payload),
    invalidate: [notificationKeys.all],
    success: "saved",
  });
}
