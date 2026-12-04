/**
 * Hook quản lý trạng thái bảng tác giả: tìm kiếm, sắp xếp, phân trang, sửa, xóa và xóa hàng loạt.
 */

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { NOVEL_ROUTES } from "../../../constants/routes";
import { useAuthors } from "../../../hooks/use-authors";
import { useBulkDeleteAuthors } from "../../../hooks/use-bulk-delete-authors";
import { useDeleteAuthor } from "../../../hooks/use-delete-author";
import type { Author } from "../../../types/author.types";

/**
 * Quản lý trạng thái và thao tác bảng tác giả.
 *
 * @returns State bảng, query danh sách tác giả, và các action.
 */
export function useAuthorTable() {
  const router = useRouter();
  const table = useTableState({ ordering: "name" });
  const query = useAuthors(table.filters);
  const remove = useDeleteAuthor();
  const bulkDelete = useBulkDeleteAuthors();

  return {
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param author - Tác giả được chọn để hiển thị hoặc thao tác.
     */
    view: (author: Author) => router.push(NOVEL_ROUTES.adminAuthorDetail(author.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param author - Tác giả được chọn để hiển thị hoặc thao tác.
     */
    edit: (author: Author) => router.push(withEditMode(NOVEL_ROUTES.adminAuthorDetail(author.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param author - Tác giả được chọn để hiển thị hoặc thao tác.
     */
    remove: (author: Author) => remove.mutateAsync(author.id),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param authors - Các tác giả được chọn để xử lý hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (authors: Author[]) => bulkDelete.mutateAsync(authors.map((a) => a.id)),
  };
}
