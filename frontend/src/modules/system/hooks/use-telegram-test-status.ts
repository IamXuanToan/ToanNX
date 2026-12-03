"use client";
import { useQuery } from "@tanstack/react-query";
import { notificationKeys } from "../constants/query-keys";
import { telegramChatService } from "../services/telegram-chat.service";

/**
 * Đọc tối đa 5 lần; kết quả SENT/FAILED/SKIPPED dừng ngay.
 *
 * @param target - Phần tử hoặc đích nhận thao tác hiện tại.
 * @returns Trạng thái và các thao tác `telegram-test-status`, gồm `data`, `error`, `isError`, `isPending`,
 * `isLoading`, `isLoadingError`, `isRefetchError`, `isSuccess`, `isPlaceholderData`, `status`,
 * `dataUpdatedAt`, `errorUpdatedAt`, `failureCount`, `failureReason`, `errorUpdateCount`, `isFetched`,
 * `isFetchedAfterMount`, `isFetching`, `isInitialLoading`, `isPaused`, `isRefetching`, `isStale`,
 * `isEnabled`, `refetch`, `fetchStatus`.
 */
export function useTelegramTestStatus(target: { chatId: string; deliveryId: string } | null) {
  return useQuery({
    queryKey: notificationKeys.telegramTest(target?.chatId ?? "", target?.deliveryId ?? ""),
    /**
     * Thực hiện `telegramChatService.testStatus` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `telegramChatService.testStatus`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) =>
      telegramChatService.testStatus(target!.chatId, target!.deliveryId, signal),
    enabled: !!target,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    /**
     * Chọn chu kỳ tải lại theo trạng thái dữ liệu và điều kiện cập nhật hiện tại.
     *
     * @param query - Từ khóa tìm kiếm hoặc trạng thái truy vấn hiện tại.
     * @returns 6000 ms khi trạng thái PENDING và dataUpdateCount nhỏ hơn 5; false để dừng polling.
     */
    refetchInterval: (query) =>
      query.state.data?.status === "PENDING" && query.state.dataUpdateCount < 5 ? 6000 : false,
  });
}
