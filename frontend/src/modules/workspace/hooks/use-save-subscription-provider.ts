"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { subscriptionProviderService } from "../services/subscription-provider.service";
import type {
  SubscriptionProvider,
  SubscriptionProviderInput,
  SubscriptionProviderPatch,
} from "../types/subscription-provider.types";

/** Ghi danh mục, chỉ invalidate trong module liên quan. */
export function useSaveSubscriptionProvider() {
  return useResourceMutation<
    { id?: string; input: SubscriptionProviderInput | SubscriptionProviderPatch },
    SubscriptionProvider
  >({
    mutationFn: ({ id, input }) =>
      id
        ? subscriptionProviderService.update(id, input)
        : subscriptionProviderService.create(input as SubscriptionProviderInput),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
