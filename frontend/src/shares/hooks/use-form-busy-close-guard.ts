"use client";

import { useRef } from "react";

/**
 * Chặn yêu cầu đóng dialog nếu form bên trong đang gửi dữ liệu.
 *
 * @param onOpenChange - Callback mở/đóng do caller kiểm soát.
 * @returns Ref gắn vào vùng chứa form và handler dành cho Dialog.onOpenChange.
 */
export function useFormBusyCloseGuard(onOpenChange: (open: boolean) => void) {
  const bodyRef = useRef<HTMLDivElement>(null);
  /**
   * Kiểm cờ busy trước khi chuyển yêu cầu đóng tới caller.
   *
   * @param open - Trạng thái mở do primitive dialog yêu cầu.
   */
  const requestOpenChange = (open: boolean) => {
    if (!open && bodyRef.current?.querySelector('form[aria-busy="true"]')) return;
    onOpenChange(open);
  };
  return { bodyRef, requestOpenChange };
}
