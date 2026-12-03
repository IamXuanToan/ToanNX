"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { subscriptionProviderService } from "../services/subscription-provider.service";
import type {
  SubscriptionProvider,
  SubscriptionProviderInput,
  SubscriptionProviderPatch,
} from "../types/subscription-provider.types";

/**
 * Ghi danh mục, chỉ invalidate trong module liên quan.
 *
 * @returns Trạng thái và các thao tác nhà cung cấp gói định kỳ, gồm `data`, `variables`, `error`,
 * `isError`, `isIdle`, `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`,
 * `failureReason`, `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useSaveSubscriptionProvider() {
  return useResourceMutation<
    { id?: string; input: SubscriptionProviderInput | SubscriptionProviderPatch },
    SubscriptionProvider
  >({
    /**
     * Thực hiện `subscriptionProviderService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `input`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `subscriptionProviderService.update`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    mutationFn: ({ id, input }) =>
      id
        ? subscriptionProviderService.update(id, input)
        : subscriptionProviderService.create(input as SubscriptionProviderInput),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
