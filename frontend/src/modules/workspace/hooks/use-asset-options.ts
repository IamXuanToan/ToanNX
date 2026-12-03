"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { workspaceKeys } from "../constants/query-keys";
import { ASSET_PERMISSIONS } from "../permissions/asset-permission";
import { assetService } from "../services/asset.service";

/**
 * Tải danh mục thiết bị khi được phép đọc, tránh request phụ 403.
 *
 * @param enabled - Bật truy vấn khi caller cần danh mục và người dùng có quyền đọc.
 * @returns Danh sách thiết bị dạng option `{ value, label }` cho bộ lọc hoặc form.
 */
export function useAssetOptions(enabled = true) {
  const canRead = usePermission(ASSET_PERMISSIONS.read);
  const query = useQuery({
    queryKey: workspaceKeys.assets.list({ ordering: "name" }),
    /**
     * Đọc danh sách thiết bị theo tên.
     *
     * @param options - Tín hiệu hủy từ React Query.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Thiết bị trong phạm vi được xem.
     */
    queryFn: ({ signal }) => assetService.listAll({ ordering: "name" }, signal),
    enabled: enabled && canRead,
  });
  return {
    ...query,
    options: (query.data ?? []).map((item) => ({
      value: item.id,
      label: item.brand ? `${item.name} (${item.brand})` : item.name,
    })),
  };
}
