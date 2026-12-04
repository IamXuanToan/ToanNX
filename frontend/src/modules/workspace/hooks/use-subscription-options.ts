"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { workspaceKeys } from "../constants/query-keys";
import { SUBSCRIPTION_PERMISSIONS } from "../permissions/subscription-permission";
import { subscriptionService } from "../services/subscription.service";

/**
 * Tải danh mục dịch vụ khi có quyền đọc, tránh request phụ 403.
 *
 * @param enabled - Bật truy vấn khi caller cần danh mục và người dùng có quyền đọc.
 * @returns Danh sách dịch vụ định kỳ dạng option `{ value, label }`.
 */
export function useSubscriptionOptions(enabled = true) {
  const canRead = usePermission(SUBSCRIPTION_PERMISSIONS.read);
  const query = useQuery({
    queryKey: workspaceKeys.subscriptions.list({ ordering: "name" }),
    /**
     * Đọc danh sách dịch vụ theo tên.
     *
     * @param options - Tín hiệu hủy từ React Query.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dịch vụ trong phạm vi được xem.
     */
    queryFn: ({ signal }) => subscriptionService.listAll({ ordering: "name" }, signal),
    enabled: enabled && canRead,
  });
  return {
    ...query,
    options: (query.data ?? []).map((item) => ({
      value: item.id,
      label: item.provider ? `${item.name} (${item.provider})` : item.name,
    })),
  };
}
