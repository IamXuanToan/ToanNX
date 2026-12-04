"use client";

import { useQuery } from "@tanstack/react-query";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";
import type { WorkspaceOptionFilters } from "../types/workspace-option.types";

/**
 * Tải đủ danh mục dùng chung theo nhóm/bộ lọc và quyền đọc.
 *
 * @param filters - Điều kiện danh mục, không giới hạn ở trang đầu.
 * @param enabled - Có quyền và cần tải danh mục.
 * @returns Query có trạng thái lỗi/refetch, truyền signal xuống service.
 */
export function useWorkspaceOptions(filters: WorkspaceOptionFilters, enabled: boolean) {
  return useQuery({
    queryKey: [...workspaceKeys.workspaceOptions.options(), filters],
    /**
     * Tải danh mục API.
     *
     * @param context - Ngữ cảnh query có tín hiệu hủy.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Toàn bộ mục phù hợp.
     */
    queryFn: ({ signal }) => workspaceOptionService.listAll(filters, signal),
    enabled,
  });
}
