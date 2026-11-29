"use client";

import { InlineLookupSelect } from "@/shares/components/common/inline-lookup-select";
import type { InvoiceTypeSelectProps } from "../../types/invoice-type.types";
import { useInvoiceTypeSelect } from "./hooks/use-invoice-type-select";

/** Ô chọn InvoiceType dùng common CRUD và quyền riêng của danh mục. */
export function InvoiceTypeSelect(props: InvoiceTypeSelectProps) {
  const state = useInvoiceTypeSelect(props);
  return <InlineLookupSelect {...state} />;
}
