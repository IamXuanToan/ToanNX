"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { pageKeys, pagePathKeys } from "../constants/query-keys";
import { pagePathService } from "../services/page-path.service";

const INVALIDATE = [pagePathKeys.all, pageKeys.all];

/**
 * Mutation xóa đường dẫn giữa.
 *
 * @returns Mutation xóa đường dẫn giữa.
 */
export function useDeletePagePath() {
  return useResourceMutation({
    /**
     * Thực hiện `pagePathService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => pagePathService.delete(id),
    invalidate: INVALIDATE,
    success: "deleted",
  });
}
