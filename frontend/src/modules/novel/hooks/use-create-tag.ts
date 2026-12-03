/**
 * Mutation tạo mới thẻ phân loại.
 */

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { novelKeys } from "../constants/query-keys";
import { tagService } from "../services/tag.service";
import type { TagCreateInput } from "../types/tag.types";

const INVALIDATE = [novelKeys.tag.all, novelKeys.novel.all];

/**
 * Hook mutation tạo mới thẻ.
 *
 * @returns Mutation tạo thẻ.
 */
export function useCreateTag() {
  return useResourceMutation({
    /**
     * Thực hiện `tagService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `tagService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: TagCreateInput) => tagService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
