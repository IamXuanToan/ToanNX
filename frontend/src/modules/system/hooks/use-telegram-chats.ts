"use client";

import { getSyncedNow } from "@/shares/lib/server-time";

import { useQuery } from "@tanstack/react-query";

import { notificationKeys } from "../constants/query-keys";
import { telegramChatService } from "../services/telegram-chat.service";

/**
 * Quản lý truy vấn liên kết Telegram, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param enabled - Có quyền và đã có bot.
 * @returns Nơi nhận Telegram của mình.
 */
export function useTelegramChats(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.chats(),
    /**
     * Thực hiện `telegramChatService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `telegramChatService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => telegramChatService.list(signal),
    enabled,
    /**
     * Chọn chu kỳ tải lại theo trạng thái dữ liệu và điều kiện cập nhật hiện tại.
     *
     * @param query - Từ khóa tìm kiếm hoặc trạng thái truy vấn hiện tại.
     * @returns 5000 ms khi còn chat pending chưa hết hạn đăng ký; false để dừng polling trong trường hợp khác.
     */
    refetchInterval: (query) =>
      query.state.data?.some(
        (chat) =>
          chat.status === "pending" &&
          chat.registrationExpiresAt &&
          Date.parse(chat.registrationExpiresAt) > getSyncedNow().getTime(),
      )
        ? 5000
        : false,
  });
}
