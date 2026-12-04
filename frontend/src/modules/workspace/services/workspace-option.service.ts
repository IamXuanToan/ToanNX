import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";
import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  WorkspaceOption,
  WorkspaceOptionInput,
  WorkspaceOptionPatch,
  WorkspaceOptionFilters,
} from "../types/workspace-option.types";

/** CRUD danh mục dùng chung theo hợp đồng API, không lọc owner tại adapter. */
const crud = createCrudService<
  WorkspaceOption,
  WorkspaceOptionFilters,
  WorkspaceOptionInput,
  WorkspaceOptionPatch
>(WORKSPACE_API_ENDPOINTS.workspaceOptions);

/** Service danh mục WorkspaceOption và thay thế các tham chiếu trước khi xóa. */
export const workspaceOptionService = {
  ...crud,
  /**
   * Thay tham chiếu sang danh mục đích rồi xóa nguồn trong transaction API.
   *
   * @param id - UUID mục nguồn đang được dùng.
   * @param replacementId - UUID mục đích cùng nhóm và còn hoạt động.
   * @returns Số tham chiếu đã được thay thế.
   * @throws ApiError Khi thiếu quyền, sai mục đích hoặc vượt giới hạn thay thế.
   */
  async replace(id: string, replacementId: string): Promise<number> {
    return (
      await apiClient.post<{ count: number }>(WORKSPACE_API_ENDPOINTS.workspaceOptionReplace(id), {
        replacementId,
      })
    ).data.count;
  },
};
