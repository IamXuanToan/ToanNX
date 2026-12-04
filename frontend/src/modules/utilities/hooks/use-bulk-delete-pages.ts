"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { pageKeys, pagePathKeys } from "../constants/query-keys";
import { pageService } from "../services/page.service";

const INVALIDATE = [pageKeys.all, pagePathKeys.all];

/**
 * Mutation xóa nhiều trang.
 *
 * @returns Mutation xóa nhiều trang.
 */
export function useBulkDeletePages() {
  return useResourceMutation({
    /**
     * Thực hiện `pageService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `pageService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (ids: string[]) => pageService.bulkDelete(ids),
    invalidate: INVALIDATE,
    success: "bulkDeleted",
  });
}
