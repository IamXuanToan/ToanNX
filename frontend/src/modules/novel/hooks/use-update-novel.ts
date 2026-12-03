/**
 * Mutation cập nhật tiểu thuyết.
 */

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { novelKeys } from "../constants/query-keys";
import { novelService } from "../services/novel.service";
import type { NovelUpdateInput } from "../types/novel.types";

const INVALIDATE = [novelKeys.novel.all];

/**
 * Hook mutation cập nhật thông tin tiểu thuyết.
 *
 * @param id - UUID tiểu thuyết.
 * @returns Mutation cập nhật tiểu thuyết.
 */
export function useUpdateNovel(id: string) {
  return useResourceMutation({
    /**
     * Thực hiện `novelService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `novelService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: NovelUpdateInput) => novelService.update(id, input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
