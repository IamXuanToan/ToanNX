"use client";

import { useQuery } from "@tanstack/react-query";

import { workspaceKeys } from "../constants/query-keys";
import { vaultItemService } from "../services/vault-item.service";

/**
 * Quản lý truy vấn mục két sắt, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param id - Khóa chính bản ghi cần thao tác.
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác. Mặc định `true`.
 * @returns Chi tiết metadata một mục Két sắt.
 */
export function useVaultItem(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: workspaceKeys.vaultItems.detail(id ?? ""),
    /**
     * Thực hiện `vaultItemService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `vaultItemService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => vaultItemService.get(id ?? "", signal),
    enabled: Boolean(id) && enabled,
  });
}
