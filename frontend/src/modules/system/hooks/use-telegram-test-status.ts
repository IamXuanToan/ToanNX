"use client";
import { useQuery } from "@tanstack/react-query";
import { notificationKeys } from "../constants/query-keys";
import { telegramChatService } from "../services/telegram-chat.service";

/** Đọc tối đa 5 lần; kết quả SENT/FAILED/SKIPPED dừng ngay. */
export function useTelegramTestStatus(target: { chatId: string; deliveryId: string } | null) {
  return useQuery({
    queryKey: notificationKeys.telegramTest(target?.chatId ?? "", target?.deliveryId ?? ""),
    queryFn: ({ signal }) =>
      telegramChatService.testStatus(target!.chatId, target!.deliveryId, signal),
    enabled: !!target,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: (query) =>
      query.state.data?.status === "PENDING" && query.state.dataUpdateCount < 5 ? 6000 : false,
  });
}
