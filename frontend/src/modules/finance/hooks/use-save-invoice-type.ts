"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { financeKeys } from "../constants/query-keys";
import { invoiceTypeService } from "../services/invoice-type.service";
import type { InvoiceType, InvoiceTypeInput, InvoiceTypePatch } from "../types/invoice-type.types";

/** Ghi danh mục, chỉ invalidate trong module liên quan. */
export function useSaveInvoiceType() {
  return useResourceMutation<
    { id?: string; input: InvoiceTypeInput | InvoiceTypePatch },
    InvoiceType
  >({
    mutationFn: ({ id, input }) =>
      id
        ? invoiceTypeService.update(id, input)
        : invoiceTypeService.create(input as InvoiceTypeInput),
    invalidate: [financeKeys.all],
    toastError: false,
  });
}
