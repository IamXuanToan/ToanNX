"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { vaultItemService } from "../services/vault-item.service";
import type { VaultItemReveal } from "../types/vault-item.types";

/**
 * Quản lý thao tác ghi mục két sắt, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation giải mã `secret` Két sắt (kiểm quyền `workspace.vault_item.reveal`).
 */
export function useRevealVaultItem() {
  return useResourceMutation<string, VaultItemReveal>({
    /**
     * Thực hiện `vaultItemService.reveal` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @returns Dữ liệu phản hồi của `vaultItemService.reveal`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (id) => vaultItemService.reveal(id),
    invalidate: [workspaceKeys.vaultItems.all],
    success: false,
  });
}
