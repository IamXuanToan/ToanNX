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

/**
 * Thực hiện thao tác `subscriptionProviderService` trên API nhà cung cấp gói định kỳ, chuyển tiếp dữ liệu và signal của caller.
 */
export const subscriptionProviderService = {
  ...crud,
  /**
   * Thực hiện thao tác `replace` trên API nhà cung cấp gói định kỳ, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param replacementId - Khóa chính `replacementId` dùng để định vị bản ghi liên quan.
   * @returns Số tham chiếu đã được chuyển sang danh mục thay thế.
   */
  async replace(id: string, replacementId: string): Promise<number> {
    return (
      await apiClient.post<{ count: number }>(
        WORKSPACE_API_ENDPOINTS.subscriptionProviderReplace(id),
        { replacementId },
      )
    ).data.count;
  },
};
