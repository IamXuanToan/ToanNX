"use client";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";

/** Thay thế toàn bộ tham chiếu trong giới hạn request rồi xóa danh mục cũ. */
export function useReplaceInvoiceType() {
  return useResourceMutation<{ id: string; replacementId: string }, number>({
    mutationFn: ({ id, replacementId }) => invoiceTypeService.replace(id, replacementId),
    invalidate: [financeKeys.all],
    toastError: false,
  });
}
