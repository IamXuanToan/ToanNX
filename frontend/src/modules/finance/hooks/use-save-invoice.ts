"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { invoiceService } from "../services/invoice.service";
import type { Invoice, InvoiceInput } from "../types/invoice.types";

/**
 * Ghi hóa đơn qua API và tải lại các query tài chính liên quan.
 *
 * @param id - UUID khi sửa; bỏ trống để tạo mới.
 * @returns Mutation trả snapshot hóa đơn; lỗi field do form hiển thị, không toast lặp.
 */
export function useSaveInvoice(id?: string) {
  return useResourceMutation<InvoiceInput, Invoice>({
    /**
     * Gửi snapshot form.
     *
     * @param input - Tiền/quan hệ và metadata hóa đơn.
     * @returns Hóa đơn đã lưu.
     */
    mutationFn: (input) => (id ? invoiceService.update(id, input) : invoiceService.create(input)),
    invalidate: [financeKeys.all],
    toastError: false,
  });
}
