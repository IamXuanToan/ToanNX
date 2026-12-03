"use client";

import type { ReactNode } from "react";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";

import { EditModeProvider } from "@/shares/components/common/edit-mode-provider";
import { useEditMode } from "@/shares/hooks/use-edit-mode";

import { InvoiceProfile } from "../../components/invoice/invoice-profile";
import { INVOICE_PERMISSIONS } from "../../permissions/invoice-permission";

/**
 * Ghép các phần giao diện và kiểm quyền trang chứng từ.
 *
 * @param props - Id, slot lịch sử.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Trang chi tiết.
 */
export function InvoiceDetailView({ id, history }: { id: string; history?: ReactNode }) {
  const canRead = usePermission(INVOICE_PERMISSIONS.read);
  const canUpdate = usePermission(INVOICE_PERMISSIONS.update);
  const isEditing = useEditMode(canUpdate);
  if (!canRead) return <ForbiddenView />;
  return (
    <EditModeProvider canEdit={canUpdate}>
      <InvoiceProfile id={id} canUpdate={isEditing} history={history} />
    </EditModeProvider>
  );
}
