"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";
import type { InvoiceType, InvoiceTypeInput, InvoiceTypePatch } from "../types/invoice-type.types";

/**
 * Tạo hoặc cập nhật loại hóa đơn dùng chung, để form tự hiện lỗi và giữ nháp.
 *
 * @returns Mutation trả bản ghi đã lưu và làm mới query thuộc module Tài chính.
 */
export function useSaveInvoiceType() {
  return useResourceMutation<
    { id?: string; input: InvoiceTypeInput | InvoiceTypePatch },
    InvoiceType
  >({
    /**
     * Phân biệt thao tác tạo/sửa theo UUID dòng đang chỉnh.
     *
     * @param options - UUID tùy chọn và payload tên/trạng thái/ngữ nghĩa.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Promise loại hóa đơn đã được API xác nhận lưu.
     */
    mutationFn: ({ id, input }) =>
      id
        ? invoiceTypeService.update(id, input)
        : invoiceTypeService.create(input as InvoiceTypeInput),
    invalidate: [financeKeys.all],
    toastError: false,
  });
}
