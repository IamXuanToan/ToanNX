/**
 * Mutation xóa hàng loạt tác giả.
 */

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { novelKeys } from "../constants/query-keys";
import { authorService } from "../services/author.service";

const INVALIDATE = [novelKeys.author.all, novelKeys.novel.all];

/**
 * Hook mutation xóa hàng loạt tác giả.
 *
 * @returns Mutation xóa nhiều tác giả.
 */
export function useBulkDeleteAuthors() {
  return useResourceMutation({
    /**
     * Thực hiện `authorService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `authorService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (ids: string[]) => authorService.bulkDelete(ids),
    invalidate: INVALIDATE,
    success: "bulkDeleted",
  });
}
