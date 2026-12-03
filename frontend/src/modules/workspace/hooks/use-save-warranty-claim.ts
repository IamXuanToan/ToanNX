"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { assetWarrantyClaimService } from "../services/asset-warranty-claim.service";
import type {
  AssetWarrantyClaim,
  AssetWarrantyClaimInput,
} from "../types/asset-warranty-claim.types";

/**
 * Quản lý thao tác ghi `save-warranty-claim`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Có ID thì sửa phiếu bảo hành, không thì tạo mới.
 * @returns Trạng thái và các thao tác `save-warranty-claim`, gồm `data`, `variables`, `error`, `isError`,
 * `isIdle`, `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`,
 * `failureReason`, `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useSaveWarrantyClaim(id?: string) {
  return useResourceMutation<AssetWarrantyClaimInput, AssetWarrantyClaim>({
    /**
     * Thực hiện `assetWarrantyClaimService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `assetWarrantyClaimService.update`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    mutationFn: (input) =>
      id ? assetWarrantyClaimService.update(id, input) : assetWarrantyClaimService.create(input),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
