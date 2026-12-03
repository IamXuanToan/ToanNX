"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { assetService } from "../services/asset.service";
import type { Asset, AssetInput } from "../types/asset.types";

/**
 * Quản lý thao tác ghi thiết bị, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Có ID thì cập nhật, không thì tạo mới Thiết bị.
 * @returns Trạng thái và các thao tác thiết bị, gồm `data`, `variables`, `error`, `isError`, `isIdle`,
 * `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`, `failureReason`,
 * `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useSaveAsset(id?: string) {
  return useResourceMutation<AssetInput, Asset>({
    /**
     * Thực hiện `assetService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `assetService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input) => (id ? assetService.update(id, input) : assetService.create(input)),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
