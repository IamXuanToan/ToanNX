"use client";

import { useQuery } from "@tanstack/react-query";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";
import type { InvoiceTypeFilters } from "../types/invoice-type.types";

/** Tải lựa chọn danh mục dùng chung, truyền signal của React Query. */
export function useInvoiceTypes(filters: InvoiceTypeFilters, enabled: boolean) {
  return useQuery({
    queryKey: [...financeKeys.invoiceTypes.options(), filters],
    queryFn: ({ signal }) => invoiceTypeService.listAll(filters, signal),
    enabled,
  });
}
