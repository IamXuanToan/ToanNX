"use client";

import { useQuery } from "@tanstack/react-query";

import { financeKeys } from "../constants/query-keys";
import { invoiceService } from "../services/invoice.service";

/**
 * Tải chi tiết hóa đơn của caller qua query có thể hủy.
 *
 * @param id - UUID bản ghi cần đọc.
 * @returns Query snapshot hóa đơn, gồm trạng thái pending/error và refetch.
 */
export function useInvoice(id: string) {
  return useQuery({
    queryKey: financeKeys.invoices.detail(id),
    /**
     * Đọc API với tín hiệu hủy.
     *
     * @param context - Ngữ cảnh query.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Chi tiết hóa đơn.
     */
    queryFn: ({ signal }) => invoiceService.get(id, signal),
  });
}
