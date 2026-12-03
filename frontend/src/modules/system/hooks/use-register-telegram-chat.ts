"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { notificationKeys } from "../constants/query-keys";
import { telegramChatService } from "../services/telegram-chat.service";
import type { TelegramRegistration } from "../types/notification.types";

/**
 * Quản lý thao tác ghi liên kết Telegram, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation tạo mã đăng ký.
 */
export function useRegisterTelegramChat() {
  return useResourceMutation<"group" | "private", TelegramRegistration>({
    /**
     * Thực hiện `telegramChatService.register` cho thao tác ghi dữ liệu.
     *
     * @param kind - Loại tài nguyên hoặc biến thể hiển thị.
     * @returns Dữ liệu phản hồi của `telegramChatService.register`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (kind) => telegramChatService.register(kind),
    invalidate: [notificationKeys.all],
    success: false,
  });
}
