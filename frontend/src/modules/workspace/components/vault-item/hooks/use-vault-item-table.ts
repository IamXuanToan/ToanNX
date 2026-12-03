"use client";

import { useState } from "react";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { useWorkspaceOptions } from "../../../hooks/use-workspace-options";
import { WORKSPACE_OPTION_PERMISSIONS } from "../../../permissions/workspace-option-permission";
import { useRouter } from "@/i18n/navigation";
import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { workspaceKeys } from "../../../constants/query-keys";
import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useDeleteVaultItem } from "../../../hooks/use-delete-vault-item";
import { useVaultItems } from "../../../hooks/use-vault-items";
import { useWorkspaceOwnerOptions } from "../../../hooks/use-workspace-owner-options";
import { VAULT_ITEM_PERMISSIONS } from "../../../permissions/vault-item-permission";
import { vaultItemService } from "../../../services/vault-item.service";
import type { VaultItem } from "../../../types/vault-item.types";
import { useVaultRevealDialog } from "./use-vault-reveal-dialog";

const FILTER_KEYS = ["category", "owner"] as const;

/**
 * Ghép bộ lọc, dữ liệu, phân trang và các thao tác của bảng mục két sắt.
 *
 * @returns State bảng Két sắt bí mật + modal giải mã.
 */
export function useVaultItemTable() {
  const router = useRouter();
  const ownerFilter = useWorkspaceOwnerOptions(VAULT_ITEM_PERMISSIONS.manageAll);
  const table = useTableState({ ordering: "-updated_at", filterKeys: FILTER_KEYS });
  const query = useVaultItems({
    ...table.filters,
    category: table.getFilterValues("category"),
    owner: ownerFilter.canFilterOwner ? table.extraFilters.owner : undefined,
  });
  const canReadOptions = usePermission(WORKSPACE_OPTION_PERMISSIONS.read);
  const lookupQuery = useWorkspaceOptions(
    {
      owner: ownerFilter.canFilterOwner ? table.extraFilters.owner : undefined,
      ordering: "sort_order,name",
    },
    canReadOptions,
  );
  /**
   * Chuyển bản ghi danh mục thành danh sách lựa chọn của control.
   *
   * @param kind - Loại tài nguyên hoặc biến thể hiển thị.
   * @returns Các lựa chọn `{ value: id, label: name }` có kind trùng bộ lọc; rỗng khi truy vấn chưa có dữ liệu.
   */
  const lookupOptions = (kind: string) =>
    (lookupQuery.data ?? [])
      .filter((entry) => entry.kind === kind)
      .map((entry) => ({ value: entry.id, label: entry.name }));
  const remove = useDeleteVaultItem();
  const bulk = useBulkActions<VaultItem>({
    service: vaultItemService,
    invalidate: [workspaceKeys.all],
  });
  const revealDialog = useVaultRevealDialog();
  const [revealItem, setRevealItem] = useState<VaultItem | null>(null);

  return {
    table,
    lookupOptions,
    query,
    ...ownerFilter,
    revealItem,
    revealDialog,
    /**
     * Bắt đầu hộp thoại xem bí mật cho mục két sắt.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    startReveal: async (item: VaultItem) => {
      setRevealItem(item);
      await revealDialog.openReveal(item.id);
    },
    /**
     * Đóng hộp thoại xem bí mật cho mục két sắt.
     *
     * @param open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
     */
    closeReveal: (open: boolean) => {
      if (!open) {
        setRevealItem(null);
        revealDialog.reset();
      }
    },
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    view: (item: VaultItem) => router.push(WORKSPACE_ROUTES.vaultDetail(item.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    edit: (item: VaultItem) => router.push(withEditMode(WORKSPACE_ROUTES.vaultDetail(item.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     */
    remove: (item: VaultItem) => remove.mutateAsync(item.id),
    bulkDelete: bulk.bulkDelete,
  };
}
