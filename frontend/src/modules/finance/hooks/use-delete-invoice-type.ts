"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";

/** Xóa danh mục chưa được dùng; backend trả 409 nếu cần thay thế. */
export function useDeleteInvoiceType() {
  return useResourceMutation<string, void>({
    mutationFn: (id) => invoiceTypeService.delete(id),
    invalidate: [financeKeys.all],
    success: "deleted",
    toastError: false,
  });
}
