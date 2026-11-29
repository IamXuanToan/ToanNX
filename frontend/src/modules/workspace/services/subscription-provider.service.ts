import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";
import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  SubscriptionProvider,
  SubscriptionProviderInput,
  SubscriptionProviderPatch,
  SubscriptionProviderFilters,
} from "../types/subscription-provider.types";

/** CRUD danh mục cá nhân theo hợp đồng chuẩn. */
const crud = createCrudService<
  SubscriptionProvider,
  SubscriptionProviderFilters,
  SubscriptionProviderInput,
  SubscriptionProviderPatch
>(WORKSPACE_API_ENDPOINTS.subscriptionProviders);

export const subscriptionProviderService = {
  ...crud,
  async replace(id: string, replacementId: string): Promise<number> {
    return (
      await apiClient.post<{ count: number }>(
        WORKSPACE_API_ENDPOINTS.subscriptionProviderReplace(id),
        { replacementId },
      )
    ).data.count;
  },
};
