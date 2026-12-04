"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { invoiceService } from "../services/invoice.service";

/**
 * Quản lý thao tác ghi chứng từ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa nhiều hóa đơn.
 */
export function useBulkDeleteInvoices() {
  return useResourceMutation<string[], number>({
    /**
     * Thực hiện `invoiceService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `invoiceService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (ids) => invoiceService.bulkDelete(ids),
    invalidate: [financeKeys.all],
    success: "bulkDeleted",
  });
}
