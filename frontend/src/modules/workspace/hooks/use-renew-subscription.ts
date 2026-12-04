"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { subscriptionService } from "../services/subscription.service";
import type { SubscriptionRenewInput } from "../types/subscription.types";
import type { SubscriptionPayment } from "../types/subscription-payment.types";

/**
 * Quản lý thao tác ghi gói định kỳ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Khóa chính bản ghi cần thao tác.
 * @returns Mutation gia hạn Dịch vụ định kỳ và ghi nhận kỳ thanh toán.
 */
export function useRenewSubscription(id: string) {
  return useResourceMutation<SubscriptionRenewInput, SubscriptionPayment>({
    /**
     * Thực hiện `subscriptionService.renew` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `subscriptionService.renew`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (input) => subscriptionService.renew(id, input),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
