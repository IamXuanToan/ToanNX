import { createCrudService } from "@/shares/lib/api/create-crud-service";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type { Role, RoleDetail, RoleFilters, RoleInput } from "../types/iam.types";

const crud = createCrudService<Role, RoleFilters, RoleInput, Omit<RoleInput, "code">, RoleDetail>(
  SYSTEM_API_ENDPOINTS.roles,
);

/** Service vai trò (BE `system/services/role_service.py`): CRUD chuẩn + bật/tắt hàng loạt. */
export const roleService = {
  ...crud,

  /**
   * Toàn bộ vai trò (kể cả đang tắt) cho bộ lọc và ô chọn: không truyền `page` → BE trả hết.
   *
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa toàn bộ vai trò theo created_at giảm dần; bỏ page để API trả danh mục không phân trang.
   */

  listAll(signal?: AbortSignal): Promise<Role[]> {
    return crud.listAll({ ordering: "-created_at" }, signal);
  },

  /**
   * Cập nhật trạng thái kích hoạt của các bản ghi được chọn.
   *
   * @param ids - Id vai trò.
   * @param isActive - Trạng thái mới.
   * @returns Số bản ghi đã cập nhật.
   */

  bulkSetActive(ids: string[], isActive: boolean): Promise<number> {
    return crud.bulkUpdate(ids, { isActive });
  },
};
