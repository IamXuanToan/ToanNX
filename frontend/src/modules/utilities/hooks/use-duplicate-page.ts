"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { pageKeys, pagePathKeys } from "../constants/query-keys";
import { pageService } from "../services/page.service";

const INVALIDATE = [pageKeys.all, pagePathKeys.all];

/**
 * Mutation nhân bản trang.
 *
 * @returns Mutation nhân bản trang.
 */
export function useDuplicatePage() {
  return useResourceMutation({
    /**
     * Thực hiện `pageService.duplicate` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @returns Dữ liệu phản hồi của `pageService.duplicate`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (id: string) => pageService.duplicate(id),
    invalidate: INVALIDATE,
  });
}
