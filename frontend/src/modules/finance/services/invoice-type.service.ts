import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";
import { FINANCE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  InvoiceType,
  InvoiceTypeInput,
  InvoiceTypePatch,
  InvoiceTypeFilters,
} from "../types/invoice-type.types";

/** CRUD loại hóa đơn dùng chung; nguồn tạo cũ không giới hạn quyền thao tác. */
const crud = createCrudService<InvoiceType, InvoiceTypeFilters, InvoiceTypeInput, InvoiceTypePatch>(
  FINANCE_API_ENDPOINTS.invoiceTypes,
);

/** API loại hóa đơn dùng chung và thao tác thay thế tham chiếu trước xóa. */
export const invoiceTypeService = {
  ...crud,
  /**
   * Thay loại nguồn bằng loại đích theo quyền danh mục và quyền sửa từng hóa đơn.
   *
   * @param id - UUID loại cần thay thế và xóa mềm.
   * @param replacementId - UUID loại đích còn hoạt động.
   * @returns Số hóa đơn được chuyển, giữ nguyên giá trị Decimal ở API.
   * @throws ApiError khi thiếu quyền, loại đích sai hoặc có xung đột nghiệp vụ.
   */
  async replace(id: string, replacementId: string): Promise<number> {
    return (
      await apiClient.post<{ count: number }>(FINANCE_API_ENDPOINTS.invoiceTypeReplace(id), {
        replacementId,
      })
    ).data.count;
  },
};
