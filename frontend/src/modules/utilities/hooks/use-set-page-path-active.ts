"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { pageKeys, pagePathKeys } from "../constants/query-keys";
import { pagePathService } from "../services/page-path.service";

const INVALIDATE = [pagePathKeys.all, pageKeys.all];

/**
 * Mutation bật hoặc tắt trạng thái hoạt động của đường dẫn giữa.
 *
 * @returns Mutation cập nhật trạng thái hoạt động.
 */
export function useSetPagePathActive() {
  return useResourceMutation({
    /**
     * Thực hiện `pagePathService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `isActive`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.isActive - Trạng thái kích hoạt mới cần áp dụng.
     * @returns Dữ liệu phản hồi của `pagePathService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      pagePathService.update(id, { isActive }),
    invalidate: INVALIDATE,
  });
}
