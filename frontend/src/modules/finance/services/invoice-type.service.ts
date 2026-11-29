import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";
import { FINANCE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  InvoiceType,
  InvoiceTypeInput,
  InvoiceTypePatch,
  InvoiceTypeFilters,
} from "../types/invoice-type.types";

/** CRUD danh mục cá nhân theo hợp đồng chuẩn. */
const crud = createCrudService<InvoiceType, InvoiceTypeFilters, InvoiceTypeInput, InvoiceTypePatch>(
  FINANCE_API_ENDPOINTS.invoiceTypes,
);

export const invoiceTypeService = {
  ...crud,
  async replace(id: string, replacementId: string): Promise<number> {
    return (
      await apiClient.post<{ count: number }>(FINANCE_API_ENDPOINTS.invoiceTypeReplace(id), {
        replacementId,
      })
    ).data.count;
  },
};
