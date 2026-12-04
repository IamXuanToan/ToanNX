"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { subscriptionService } from "../services/subscription.service";
import type { SubscriptionFilters } from "../types/subscription.types";

/**
 * Quản lý truy vấn gói định kỳ, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách Dịch vụ định kỳ.
 */
export function useSubscriptions(
  filters: SubscriptionFilters,
  options: { enabled?: boolean } = {},
) {
  return useListQuery(
    workspaceKeys.subscriptions.list(filters),
    (signal) => subscriptionService.list(filters, signal),
    options,
  );
}
