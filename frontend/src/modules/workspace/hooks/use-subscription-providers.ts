"use client";

import { useQuery } from "@tanstack/react-query";
import { workspaceKeys } from "../constants/query-keys";
import { subscriptionProviderService } from "../services/subscription-provider.service";
import type { SubscriptionProviderFilters } from "../types/subscription-provider.types";

/** Tải lựa chọn danh mục dùng chung, truyền signal của React Query. */
export function useSubscriptionProviders(filters: SubscriptionProviderFilters, enabled: boolean) {
  return useQuery({
    queryKey: [...workspaceKeys.subscriptionProviders.options(), filters],
    queryFn: ({ signal }) => subscriptionProviderService.listAll(filters, signal),
    enabled,
  });
}
