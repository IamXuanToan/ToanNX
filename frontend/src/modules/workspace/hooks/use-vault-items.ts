"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { vaultItemService } from "../services/vault-item.service";
import type { VaultItemFilters } from "../types/vault-item.types";

/**
 * Quản lý truy vấn mục két sắt, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách mục Két sắt bí mật (chỉ metadata + 4 ký tự cuối).
 */
export function useVaultItems(filters: VaultItemFilters, options: { enabled?: boolean } = {}) {
  return useListQuery(
    workspaceKeys.vaultItems.list(filters),
    (signal) => vaultItemService.list(filters, signal),
    options,
  );
}
