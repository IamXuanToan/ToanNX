"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useRevealVaultItem } from "../../../hooks/use-reveal-vault-item";
import type { VaultItemReveal } from "../../../types/vault-item.types";

/**
 * Điều phối dữ liệu và các tương tác của giao diện mục két sắt.
 *
 * @returns State giải mã mục Két sắt và sao chép secret vào clipboard.
 */
export function useVaultRevealDialog() {
  const t = useTranslations("workspace.vault");
  const reveal = useRevealVaultItem();
  const [revealed, setRevealed] = useState<VaultItemReveal | null>(null);

  return {
    revealed,
    isRevealing: reveal.isPending,
    /**
     * Mở hộp thoại xem bí mật cho mục két sắt.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    openReveal: async (id: string) => {
      setRevealed(null);
      const data = await reveal.mutateAsync(id);
      setRevealed(data);
    },
    /**
     * Khôi phục trạng thái ban đầu và dọn dữ liệu tạm của giao diện.
     */
    reset: () => setRevealed(null),
    /**
     * Sao chép bí mật két sắt cho mục két sắt.
     */
    copySecret: async () => {
      if (!revealed?.secret || typeof navigator === "undefined" || !navigator.clipboard) return;
      await navigator.clipboard.writeText(revealed.secret);
      toast.success(t("copied"));
    },
  };
}
