"use client";

import { useState } from "react";
import { useFormBusyCloseGuard } from "@/shares/hooks/use-form-busy-close-guard";

/**
 * Quản lý portal slot và chặn thao tác đóng dialog khi form con đang gửi.
 *
 * @param onOpenChange - Callback cập nhật trạng thái mở do caller kiểm soát.
 * @returns Slot chân, ref thân dialog và handler mở/đóng có kiểm form aria-busy.
 */
export function useFormDialog(onOpenChange: (open: boolean) => void) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const { bodyRef, requestOpenChange } = useFormBusyCloseGuard(onOpenChange);

  return {
    slot,
    setSlot,
    bodyRef,
    requestOpenChange,
  };
}
