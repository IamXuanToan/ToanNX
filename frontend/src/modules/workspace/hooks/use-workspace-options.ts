"use client";

import { useQuery } from "@tanstack/react-query";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";
import type { WorkspaceOptionFilters } from "../types/workspace-option.types";

/** Tải lựa chọn danh mục dùng chung, truyền signal của React Query. */
export function useWorkspaceOptions(filters: WorkspaceOptionFilters, enabled: boolean) {
  return useQuery({
    queryKey: [...workspaceKeys.workspaceOptions.options(), filters],
    queryFn: ({ signal }) => workspaceOptionService.listAll(filters, signal),
    enabled,
  });
}
