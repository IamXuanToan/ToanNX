"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";

/**
 * Xóa loại hóa đơn chưa được dùng, chuyển lỗi 409 cho popup chọn thay thế.
 *
 * @returns Mutation xóa UUID, thông báo thành công và làm mới query Tài chính.
 */
export function useDeleteInvoiceType() {
  return useResourceMutation<string, void>({
    /**
     * Gửi yêu cầu xóa loại đang xác nhận trong popup.
     *
     * @param id - UUID loại hóa đơn cần xóa.
     * @returns Promise hoàn tất khi API xác nhận xóa mềm.
     */
    mutationFn: (id) => invoiceTypeService.delete(id),
    invalidate: [financeKeys.all],
    success: "deleted",
    toastError: false,
  });
}
