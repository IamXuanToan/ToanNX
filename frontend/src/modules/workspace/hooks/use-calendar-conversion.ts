"use client";

import { useQuery } from "@tanstack/react-query";

import { workspaceKeys } from "../constants/query-keys";
import { calendarConversionService } from "../services/calendar-conversion.service";
import type { CalendarConversionInput } from "../types/calendar-conversion.types";

/**
 * Query riêng cho từng ngày nguồn để kết quả cũ không ghi đè ngày vừa nhập.
 *
 * @param params - Tham số route Next.js, được phân giải trước khi dựng View.
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Trạng thái và các thao tác lịch vạn niên, gồm `data`, `error`, `isError`, `isPending`,
 * `isLoading`, `isLoadingError`, `isRefetchError`, `isSuccess`, `isPlaceholderData`, `status`,
 * `dataUpdatedAt`, `errorUpdatedAt`, `failureCount`, `failureReason`, `errorUpdateCount`, `isFetched`,
 * `isFetchedAfterMount`, `isFetching`, `isInitialLoading`, `isPaused`, `isRefetching`, `isStale`,
 * `isEnabled`, `refetch`, `fetchStatus`.
 */
export function useCalendarConversion(params: CalendarConversionInput, enabled: boolean) {
  return useQuery({
    queryKey: workspaceKeys.calendarConvertDate(params),
    /**
     * Thực hiện `calendarConversionService.convert` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `calendarConversionService.convert`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    queryFn: ({ signal }) => calendarConversionService.convert(params, signal),
    enabled,
    retry: false,
    staleTime: Infinity,
  });
}
