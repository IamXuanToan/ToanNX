"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { vaultItemService } from "../services/vault-item.service";
import type {
  VaultItem,
  VaultItemCreateInput,
  VaultItemUpdateInput,
} from "../types/vault-item.types";

/**
 * Quản lý thao tác ghi mục két sắt, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Có ID thì sửa (secret rỗng = giữ nguyên), không thì tạo mục Két sắt.
 * @returns Trạng thái và các thao tác mục két sắt, gồm `data`, `variables`, `error`, `isError`, `isIdle`,
 * `isPending`, `isSuccess`, `status`, `mutate`, `reset`, `context`, `failureCount`, `failureReason`,
 * `isPaused`, `submittedAt`, `mutateAsync`.
 */
export function useSaveVaultItem(id?: string) {
  return useResourceMutation<VaultItemCreateInput | VaultItemUpdateInput, VaultItem>({
    /**
     * Thực hiện `vaultItemService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `vaultItemService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (input) =>
      id
        ? vaultItemService.update(id, input as VaultItemUpdateInput)
        : vaultItemService.create(input as VaultItemCreateInput),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
