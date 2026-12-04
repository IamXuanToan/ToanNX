"use client";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";

/**
 * Thay các tham chiếu hóa đơn trong giới hạn request rồi xóa mềm loại nguồn.
 *
 * @returns Mutation số hóa đơn đã chuyển; lỗi giữ popup, thành công làm mới module Tài chính.
 */
export function useReplaceInvoiceType() {
  return useResourceMutation<{ id: string; replacementId: string }, number>({
    /**
     * Yêu cầu backend kiểm quyền hóa đơn và chuyển sang loại đích trong transaction.
     *
     * @param options - UUID loại nguồn và loại thay thế đang hoạt động.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.replacementId - Khóa chính danh mục sẽ nhận các tham chiếu sau thao tác thay thế.
     * @returns Promise số hóa đơn được chuyển.
     */
    mutationFn: ({ id, replacementId }) => invoiceTypeService.replace(id, replacementId),
    invalidate: [financeKeys.all],
    toastError: false,
  });
}
