"use client";

import { useState } from "react";

import { useVaultItem } from "../../../hooks/use-vault-item";
import { useVaultRevealDialog } from "./use-vault-reveal-dialog";

/**
 * Điều phối dữ liệu và các tương tác của giao diện mục két sắt.
 *
 * @param id - Khóa chính bản ghi cần thao tác.
 * @returns Query chi tiết mục Két sắt và dialog giải mã.
 */
export function useVaultItemDetail(id: string) {
  const query = useVaultItem(id);
  const [revealOpen, setRevealOpen] = useState(false);
  const revealDialog = useVaultRevealDialog();

  return {
    query,
    revealOpen,
    revealDialog,
    /**
     * Mở hộp thoại xem bí mật cho mục két sắt.
     */
    openReveal: async () => {
      setRevealOpen(true);
      await revealDialog.openReveal(id);
    },
    /**
     * Đóng hộp thoại xem bí mật cho mục két sắt.
     *
     * @param open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
     */
    closeReveal: (open: boolean) => {
      setRevealOpen(open);
      if (!open) revealDialog.reset();
    },
  };
}
