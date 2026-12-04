"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { subscriptionPaymentService } from "../services/subscription-payment.service";
import type { SubscriptionPaymentFilters } from "../types/subscription-payment.types";

/**
 * Quản lý truy vấn thanh toán gói định kỳ, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Lịch sử thanh toán gia hạn dịch vụ định kỳ.
 */
export function useSubscriptionPayments(
  filters: SubscriptionPaymentFilters,
  options: { enabled?: boolean } = {},
) {
  return useListQuery(
    workspaceKeys.subscriptionPayments.list(filters),
    (signal) => subscriptionPaymentService.list(filters, signal),
    options,
  );
}
