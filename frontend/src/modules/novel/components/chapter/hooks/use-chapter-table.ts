/**
 * Hook quản lý trạng thái bảng chương truyện.
 */

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { novelKeys } from "../../../constants/query-keys";
import { chapterService } from "../../../services/chapter.service";
import { NOVEL_ROUTES } from "../../../constants/routes";
import { useChapters } from "../../../hooks/use-chapters";
import { useDeleteChapter } from "../../../hooks/use-delete-chapter";
import type { ChapterListItem } from "../../../types/chapter.types";

/**
 * Quản lý bảng chương truyện.
 *
 * @param novelId - Tùy chọn lọc theo novelId cụ thể.
 * @param novelId.novelId - Khóa chính truyện liên quan tới danh sách chương hoặc lịch sử.
 * @returns State bảng, query danh sách chương và các action.
 */
export function useChapterTable({ novelId }: { novelId?: string } = {}) {
  const router = useRouter();
  const table = useTableState({ ordering: "chapter_number" });
  const query = useChapters({
    ...table.filters,
    ...(novelId ? { novel: novelId } : {}),
  });
  const remove = useDeleteChapter();

  const bulk = useBulkActions<ChapterListItem>({
    service: chapterService,
    invalidate: [novelKeys.chapter.all, novelKeys.novel.all],
  });
  return {
    bulkDelete: bulk.bulkDelete,
    /**
     * Cập nhật trạng thái xuất bản cho các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetPublished: (rows: ChapterListItem[], value: boolean) =>
      bulk.bulkUpdate(rows, { isPublished: value }),
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
     */
    view: (chapter: ChapterListItem) => router.push(NOVEL_ROUTES.adminChapterDetail(chapter.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
     */
    edit: (chapter: ChapterListItem) =>
      router.push(withEditMode(NOVEL_ROUTES.adminChapterDetail(chapter.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
     */
    remove: (chapter: ChapterListItem) => remove.mutateAsync(chapter.id),
  };
}
