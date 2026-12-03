/**
 * Mutation xóa một chương truyện.
 */

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { novelKeys } from "../constants/query-keys";
import { chapterService } from "../services/chapter.service";

const INVALIDATE = [novelKeys.chapter.all, novelKeys.novel.all];

/**
 * Hook mutation xóa chương truyện.
 *
 * @returns Mutation xóa chương.
 */
export function useDeleteChapter() {
  return useResourceMutation({
    /**
     * Thực hiện `chapterService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => chapterService.delete(id),
    invalidate: INVALIDATE,
    success: "deleted",
  });
}
