"use client";

import { useQuery } from "@tanstack/react-query";
import { workspaceKeys } from "../constants/query-keys";
import { subscriptionProviderService } from "../services/subscription-provider.service";
import type { SubscriptionProviderFilters } from "../types/subscription-provider.types";

/**
 * Tải lựa chọn danh mục dùng chung, truyền signal của React Query.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Trạng thái và các thao tác nhà cung cấp gói định kỳ, gồm `data`, `error`, `isError`,
 * `isPending`, `isLoading`, `isLoadingError`, `isRefetchError`, `isSuccess`, `isPlaceholderData`,
 * `status`, `dataUpdatedAt`, `errorUpdatedAt`, `failureCount`, `failureReason`, `errorUpdateCount`,
 * `isFetched`, `isFetchedAfterMount`, `isFetching`, `isInitialLoading`, `isPaused`, `isRefetching`,
 * `isStale`, `isEnabled`, `refetch`, `fetchStatus`.
 */
export function useSubscriptionProviders(filters: SubscriptionProviderFilters, enabled: boolean) {
  return useQuery({
    queryKey: [...workspaceKeys.subscriptionProviders.options(), filters],
    /**
     * Thực hiện `subscriptionProviderService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `subscriptionProviderService.listAll`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    queryFn: ({ signal }) => subscriptionProviderService.listAll(filters, signal),
    enabled,
  });
}
