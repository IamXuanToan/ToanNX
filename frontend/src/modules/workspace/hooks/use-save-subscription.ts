"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { subscriptionService } from "../services/subscription.service";
import type { Subscription, SubscriptionInput } from "../types/subscription.types";

/**
 * Quản lý thao tác ghi gói định kỳ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Có ID thì cập nhật, không thì tạo Dịch vụ định kỳ.
 * @returns Trạng thái và các thao tác gói định kỳ, gồm `data`, `variables`, `error`, `isError`, `isIdle`,
 * `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`, `failureReason`,
 * `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useSaveSubscription(id?: string) {
  return useResourceMutation<SubscriptionInput, Subscription>({
    /**
     * Thực hiện `subscriptionService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `subscriptionService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (input) =>
      id ? subscriptionService.update(id, input) : subscriptionService.create(input),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
