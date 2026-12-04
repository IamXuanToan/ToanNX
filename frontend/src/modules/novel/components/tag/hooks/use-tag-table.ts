/**
 * Hook quản lý trạng thái bảng thẻ.
 */

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { NOVEL_ROUTES } from "../../../constants/routes";
import { useBulkDeleteTags } from "../../../hooks/use-bulk-delete-tags";
import { useDeleteTag } from "../../../hooks/use-delete-tag";
import { useTags } from "../../../hooks/use-tags";
import type { Tag } from "../../../types/tag.types";

/**
 * Quản lý bảng thẻ phân loại.
 *
 * @returns State bảng, query danh sách thẻ và các action.
 */
export function useTagTable() {
  const router = useRouter();
  const table = useTableState({ ordering: "name" });
  const query = useTags(table.filters);
  const remove = useDeleteTag();
  const bulkDelete = useBulkDeleteTags();

  return {
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param tag - Thẻ truyện được chọn để hiển thị hoặc thao tác.
     */
    view: (tag: Tag) => router.push(NOVEL_ROUTES.adminTagDetail(tag.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param tag - Thẻ truyện được chọn để hiển thị hoặc thao tác.
     */
    edit: (tag: Tag) => router.push(withEditMode(NOVEL_ROUTES.adminTagDetail(tag.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param tag - Thẻ truyện được chọn để hiển thị hoặc thao tác.
     */
    remove: (tag: Tag) => remove.mutateAsync(tag.id),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param tags - Các thẻ truyện được chọn để xử lý hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (tags: Tag[]) => bulkDelete.mutateAsync(tags.map((t) => t.id)),
  };
}
