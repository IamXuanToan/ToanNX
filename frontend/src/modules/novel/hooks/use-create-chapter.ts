/**
 * Mutation tạo mới chương truyện.
 */

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { novelKeys } from "../constants/query-keys";
import { chapterService } from "../services/chapter.service";
import type { ChapterCreateInput } from "../types/novel.types";

const INVALIDATE = [novelKeys.chapter.all, novelKeys.novel.all];

/**
 * Hook mutation tạo mới chương truyện.
 *
 * @returns Mutation tạo chương.
 */
export function useCreateChapter() {
  return useResourceMutation({
    /**
     * Thực hiện `chapterService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `chapterService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: ChapterCreateInput) => chapterService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
