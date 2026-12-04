"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";
import type { ShortLinkStatus } from "../types/short-link.types";

const INVALIDATE = [shortLinkKeys.all];

/**
 * Mutation bật hoặc tắt trạng thái của nhiều liên kết rút gọn hàng loạt.
 *
 * @returns Mutation cập nhật trạng thái link hàng loạt.
 */
export function useBulkSetShortLinkStatus() {
  return useResourceMutation({
    /**
     * Thực hiện `shortLinkService.bulkSetStatus` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `status`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
     * @returns Dữ liệu phản hồi của `shortLinkService.bulkSetStatus`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ ids, status }: { ids: string[]; status: ShortLinkStatus }) =>
      shortLinkService.bulkSetStatus(ids, status),
    invalidate: INVALIDATE,
    success: "bulkUpdated",
  });
}
