/**
 * Hook quản lý trạng thái bảng thể loại.
 */

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { NOVEL_ROUTES } from "../../../constants/routes";
import { useBulkDeleteGenres } from "../../../hooks/use-bulk-delete-genres";
import { useDeleteGenre } from "../../../hooks/use-delete-genre";
import { useGenres } from "../../../hooks/use-genres";
import type { Genre } from "../../../types/genre.types";

/**
 * Quản lý bảng thể loại.
 *
 * @returns State bảng, query danh sách thể loại và các action.
 */
export function useGenreTable() {
  const router = useRouter();
  const table = useTableState({ ordering: "name" });
  const query = useGenres(table.filters);
  const remove = useDeleteGenre();
  const bulkDelete = useBulkDeleteGenres();

  return {
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param genre - Thể loại được chọn để hiển thị hoặc thao tác.
     */
    view: (genre: Genre) => router.push(NOVEL_ROUTES.adminGenreDetail(genre.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param genre - Thể loại được chọn để hiển thị hoặc thao tác.
     */
    edit: (genre: Genre) => router.push(withEditMode(NOVEL_ROUTES.adminGenreDetail(genre.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param genre - Thể loại được chọn để hiển thị hoặc thao tác.
     */
    remove: (genre: Genre) => remove.mutateAsync(genre.id),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param genres - Các thể loại được chọn để xử lý hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (genres: Genre[]) => bulkDelete.mutateAsync(genres.map((g) => g.id)),
  };
}
