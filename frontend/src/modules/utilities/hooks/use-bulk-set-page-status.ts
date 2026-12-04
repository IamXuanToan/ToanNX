"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { pageKeys, pagePathKeys } from "../constants/query-keys";
import { pageService } from "../services/page.service";
import type { PageStatus } from "../types/page.types";

const INVALIDATE = [pageKeys.all, pagePathKeys.all];

/**
 * Mutation đổi trạng thái nhiều trang.
 *
 * @returns Mutation cập nhật trạng thái nhiều trang.
 */
export function useBulkSetPageStatus() {
  return useResourceMutation({
    /**
     * Thực hiện `pageService.bulkSetStatus` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `status`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
     * @returns Dữ liệu phản hồi của `pageService.bulkSetStatus`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ ids, status }: { ids: string[]; status: PageStatus }) =>
      pageService.bulkSetStatus(ids, status),
    invalidate: INVALIDATE,
    success: "bulkUpdated",
  });
}
