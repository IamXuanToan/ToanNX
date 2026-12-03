"use client";

import { useQuery } from "@tanstack/react-query";

import { notificationKeys } from "../constants/query-keys";
import { telegramBotService } from "../services/telegram-bot.service";

/**
 * Quản lý truy vấn `telegram-bot`, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param enabled - Kích hoạt query.
 * @returns Metadata Bot Telegram dùng chung của hệ thống.
 */
export function useTelegramBot(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.telegramBot(),
    /**
     * Thực hiện `telegramBotService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `telegramBotService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => telegramBotService.get(signal),
    enabled,
  });
}
