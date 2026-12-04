"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { telegramChatService } from "../services/telegram-chat.service";

/**
 * Quản lý thao tác ghi liên kết Telegram, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xác minh / gửi thử.
 */
export function useTelegramChatAction() {
  return useResourceMutation<
    { id: string; action: "verify" | "test"; idempotencyKey?: string },
    Awaited<ReturnType<typeof telegramChatService.action>>
  >({
    /**
     * Thực hiện `telegramChatService.action` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `action`, `idempotencyKey`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.action - Mã thao tác cần thực hiện hoặc hiển thị.
     * @param options.idempotencyKey - Khóa chống thực hiện lặp của request hiện tại.
     * @returns Dữ liệu phản hồi của `telegramChatService.action`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ id, action, idempotencyKey }) =>
      telegramChatService.action(id, action, idempotencyKey),
    invalidate: [notificationKeys.all],
    success: "saved",
  });
}
