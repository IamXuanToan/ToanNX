/**
 * Mutation tạo mới thể loại.
 */

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { novelKeys } from "../constants/query-keys";
import { genreService } from "../services/genre.service";
import type { GenreCreateInput } from "../types/genre.types";

const INVALIDATE = [novelKeys.genre.all, novelKeys.novel.all];

/**
 * Hook mutation tạo mới thể loại.
 *
 * @returns Mutation tạo thể loại.
 */
export function useCreateGenre() {
  return useResourceMutation({
    /**
     * Thực hiện `genreService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `genreService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: GenreCreateInput) => genreService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
