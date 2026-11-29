import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";
import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  WorkspaceOption,
  WorkspaceOptionInput,
  WorkspaceOptionPatch,
  WorkspaceOptionFilters,
} from "../types/workspace-option.types";

/** CRUD danh mục cá nhân theo hợp đồng chuẩn. */
const crud = createCrudService<
  WorkspaceOption,
  WorkspaceOptionFilters,
  WorkspaceOptionInput,
  WorkspaceOptionPatch
>(WORKSPACE_API_ENDPOINTS.workspaceOptions);

export const workspaceOptionService = {
  ...crud,
  async replace(id: string, replacementId: string): Promise<number> {
    return (
      await apiClient.post<{ count: number }>(WORKSPACE_API_ENDPOINTS.workspaceOptionReplace(id), {
        replacementId,
      })
    ).data.count;
  },
};
