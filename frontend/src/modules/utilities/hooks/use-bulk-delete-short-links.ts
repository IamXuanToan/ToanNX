"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";

const INVALIDATE = [shortLinkKeys.all];

/**
 * Mutation xóa mềm nhiều liên kết rút gọn hàng loạt.
 *
 * @returns Mutation xóa nhiều link.
 */
export function useBulkDeleteShortLinks() {
  return useResourceMutation({
    /**
     * Thực hiện `shortLinkService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `shortLinkService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (ids: string[]) => shortLinkService.bulkDelete(ids),
    invalidate: INVALIDATE,
    success: "bulkDeleted",
  });
}
