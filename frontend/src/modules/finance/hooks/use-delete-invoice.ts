"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { invoiceService } from "../services/invoice.service";

/**
 * Quản lý thao tác ghi chứng từ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa hóa đơn.
 */
export function useDeleteInvoice() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `invoiceService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => invoiceService.delete(id),
    invalidate: [financeKeys.all],
    success: "deleted",
  });
}
