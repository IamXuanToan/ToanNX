"use client";

import { useState } from "react";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { ATTACHMENT_PERMISSIONS } from "@/modules/system/permissions/attachment-permission";

/**
 * Quản lý trạng thái mở thư viện và quyền tải tệp từ form hóa đơn.
 *
 * @returns Trạng thái mở/đóng cùng quyền tạo tệp của người đăng nhập.
 */
export function useInvoiceAttachmentsField() {
  const [open, setOpen] = useState(false);
  const canUpload = usePermission(ATTACHMENT_PERMISSIONS.create);
  return { open, setOpen, canUpload };
}
