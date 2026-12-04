"use client";

import { useQuery } from "@tanstack/react-query";

import { workspaceKeys } from "../constants/query-keys";
import { assetWarrantyClaimService } from "../services/asset-warranty-claim.service";

/**
 * Quản lý truy vấn `warranty-claim`, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param id - Khóa chính bản ghi cần thao tác.
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác. Mặc định `true`.
 * @returns Chi tiết một Phiếu bảo hành / sửa chữa.
 */
export function useWarrantyClaim(id: string | undefined, enabled = true) {
  return useQuery({
    queryKey: workspaceKeys.warrantyClaims.detail(id ?? ""),
    /**
     * Thực hiện `assetWarrantyClaimService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `assetWarrantyClaimService.get`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => assetWarrantyClaimService.get(id ?? "", signal),
    enabled: Boolean(id) && enabled,
  });
}
