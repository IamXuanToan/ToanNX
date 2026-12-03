"use client";

import { useState } from "react";

import { useSubscriptionProviders } from "../../../hooks/use-subscription-providers";
import { SUBSCRIPTION_PROVIDER_PERMISSIONS } from "../../../permissions/subscription-provider-permission";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useWorkspaceOptions } from "../../../hooks/use-workspace-options";
import { WORKSPACE_OPTION_PERMISSIONS } from "../../../permissions/workspace-option-permission";
import { useRouter } from "@/i18n/navigation";
import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { workspaceKeys } from "../../../constants/query-keys";
import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useDeleteSubscription } from "../../../hooks/use-delete-subscription";
import { useSubscriptions } from "../../../hooks/use-subscriptions";
import { useWorkspaceOwnerOptions } from "../../../hooks/use-workspace-owner-options";
import { SUBSCRIPTION_PERMISSIONS } from "../../../permissions/subscription-permission";
import { subscriptionService } from "../../../services/subscription.service";
import type { Subscription } from "../../../types/subscription.types";

const FILTER_KEYS = ["providerRef", "category", "billingCycle", "isActive", "owner"] as const;

/**
 * Quản lý thao tác ghi gói định kỳ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns State bảng Dịch vụ định kỳ + dialog Gia hạn.
 */
export function useSubscriptionTable() {
  const router = useRouter();
  const ownerFilter = useWorkspaceOwnerOptions(SUBSCRIPTION_PERMISSIONS.manageAll);
  const table = useTableState({ ordering: "renew_date", filterKeys: FILTER_KEYS });
  const isActiveRaw = table.extraFilters.isActive;
  const query = useSubscriptions({
    ...table.filters,
    category: table.getFilterValues("category"),
    providerRef: table.extraFilters.providerRef,
    billingCycle: table.getFilterValues("billingCycle"),
    isActive: isActiveRaw === "true" ? true : isActiveRaw === "false" ? false : undefined,
    owner: ownerFilter.canFilterOwner ? table.extraFilters.owner : undefined,
  });
  const canReadProviders = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.read);
  const providers = useSubscriptionProviders({}, canReadProviders);
  const canReadOptions = usePermission(WORKSPACE_OPTION_PERMISSIONS.read);
  const lookupQuery = useWorkspaceOptions(
    {
      owner: ownerFilter.canFilterOwner ? table.extraFilters.owner : undefined,
      ordering: "sort_order,name",
    },
    canReadOptions,
  );
  /**
   * Chuyển bản ghi danh mục thành danh sách lựa chọn của control.
   *
   * @param kind - Loại tài nguyên hoặc biến thể hiển thị.
   * @returns Các lựa chọn `{ value: id, label: name }` có kind trùng bộ lọc; rỗng khi truy vấn chưa có dữ liệu.
   */
  const lookupOptions = (kind: string) =>
    (lookupQuery.data ?? [])
      .filter((entry) => entry.kind === kind)
      .map((entry) => ({ value: entry.id, label: entry.name }));
  const remove = useDeleteSubscription();
  const toggleActive = useResourceMutation<{ id: string; isActive: boolean }, Subscription>({
    /**
     * Thực hiện `subscriptionService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `isActive`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.isActive - Trạng thái kích hoạt mới cần áp dụng.
     * @returns Dữ liệu phản hồi của `subscriptionService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ id, isActive }) => subscriptionService.update(id, { isActive }),
    invalidate: [workspaceKeys.all],
  });
  const bulk = useBulkActions<Subscription>({
    service: subscriptionService,
    invalidate: [workspaceKeys.all],
  });
  const [renewTarget, setRenewTarget] = useState<Subscription | null>(null);

  return {
    table,
    lookupOptions,
    providerOptions: (providers.data ?? []).map((entry) => ({
      value: entry.id,
      label: entry.name,
    })),
    query,
    ...ownerFilter,
    renewTarget,
    setRenewTarget,
    /**
     * Đổi trạng thái kích hoạt của bản ghi được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     */
    toggleActive: (item: Subscription, isActive: boolean) =>
      toggleActive.mutate({ id: item.id, isActive }),
    /**
     * Cập nhật trạng thái kích hoạt của các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetActive: (rows: Subscription[], isActive: boolean) => bulk.bulkUpdate(rows, { isActive }),
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    view: (item: Subscription) => router.push(WORKSPACE_ROUTES.subscriptionDetail(item.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    edit: (item: Subscription) =>
      router.push(withEditMode(WORKSPACE_ROUTES.subscriptionDetail(item.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    remove: (item: Subscription) => remove.mutateAsync(item.id),
    bulkDelete: bulk.bulkDelete,
  };
}
