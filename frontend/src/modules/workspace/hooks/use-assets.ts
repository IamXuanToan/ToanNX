"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { assetService } from "../services/asset.service";
import type { AssetFilters } from "../types/asset.types";

/**
 * Quản lý truy vấn thiết bị, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách Thiết bị cá nhân (có phân trang).
 */
export function useAssets(filters: AssetFilters, options: { enabled?: boolean } = {}) {
  return useListQuery(
    workspaceKeys.assets.list(filters),
    (signal) => assetService.list(filters, signal),
    options,
  );
}
