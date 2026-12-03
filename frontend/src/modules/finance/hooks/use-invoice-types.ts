"use client";

import { useQuery } from "@tanstack/react-query";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";
import type { InvoiceTypeFilters } from "../types/invoice-type.types";

/**
 * Tải loại hóa đơn dùng chung khi caller có quyền đọc và đang cần danh sách.
 *
 * @param filters - Điều kiện lọc/sắp xếp danh mục từ caller.
 * @param enabled - Bật query sau khi caller kiểm quyền đọc.
 * @returns Query toàn danh mục khớp filter, hỗ trợ hủy request.
 */
export function useInvoiceTypes(filters: InvoiceTypeFilters, enabled: boolean) {
  return useQuery({
    queryKey: [...financeKeys.invoiceTypes.options(), filters],
    /**
     * Tải toàn bộ lựa chọn qua service theo signal do React Query cung cấp.
     *
     * @param options - Ngữ cảnh query với AbortSignal.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Promise các loại hóa đơn khớp filter.
     */
    queryFn: ({ signal }) => invoiceTypeService.listAll(filters, signal),
    enabled,
  });
}
