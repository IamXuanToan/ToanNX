"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { assetWarrantyClaimService } from "../services/asset-warranty-claim.service";
import type { AssetWarrantyClaimFilters } from "../types/asset-warranty-claim.types";

/**
 * Quản lý truy vấn `warranty-claims`, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách Phiếu bảo hành / sửa chữa thiết bị.
 */
export function useWarrantyClaims(
  filters: AssetWarrantyClaimFilters,
  options: { enabled?: boolean } = {},
) {
  return useListQuery(
    workspaceKeys.warrantyClaims.list(filters),
    (signal) => assetWarrantyClaimService.list(filters, signal),
    options,
  );
}
