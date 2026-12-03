/**
 * Mutation cập nhật tác giả.
 */

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { novelKeys } from "../constants/query-keys";
import { authorService } from "../services/author.service";
import type { AuthorUpdateInput } from "../types/author.types";

const INVALIDATE = [novelKeys.author.all, novelKeys.novel.all];

/**
 * Hook mutation cập nhật thông tin tác giả.
 *
 * @param id - UUID tác giả.
 * @returns Mutation cập nhật tác giả.
 */
export function useUpdateAuthor(id: string) {
  return useResourceMutation({
    /**
     * Thực hiện `authorService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `authorService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: AuthorUpdateInput) => authorService.update(id, input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
