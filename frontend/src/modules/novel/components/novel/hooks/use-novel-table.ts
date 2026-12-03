/**
 * Hook quản lý trạng thái bảng quản trị danh sách tiểu thuyết.
 *
 * Bao gồm tìm kiếm, lọc trạng thái, phân trang URL, sắp xếp và các thao tác xóa đơn lẻ/hàng loạt.
 */

"use client";

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { novelKeys } from "../../../constants/query-keys";
import { novelService } from "../../../services/novel.service";
import { NOVEL_ROUTES } from "../../../constants/routes";
import { useDeleteNovel } from "../../../hooks/use-delete-novel";
import { useNovels } from "../../../hooks/use-novels";
import type { Novel } from "../../../types/novel.types";

/**
 * Quản lý trạng thái và các hành động của bảng tiểu thuyết quản trị.
 *
 * @returns State bảng, kết quả query danh sách và các hàm xóa / xóa hàng loạt.
 */
export function useNovelTable() {
  const router = useRouter();
  const table = useTableState({
    ordering: "-created_at",
    filterKeys: ["status"],
  });

  const statusValues = table.getFilterValues("status");
  const query = useNovels({
    ...table.filters,
    status: statusValues.length ? statusValues : undefined,
  });

  const remove = useDeleteNovel();
  const bulk = useBulkActions<Novel>({ service: novelService, invalidate: [novelKeys.novel.all] });
  return {
    bulkDelete: bulk.bulkDelete,
    /**
     * Cập nhật trạng thái xuất bản cho các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetPublished: (rows: Novel[], value: boolean) =>
      bulk.bulkUpdate(rows, { isPublished: value }),
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param novel - Truyện được chọn để hiển thị hoặc thao tác.
     */
    view: (novel: Novel) => router.push(NOVEL_ROUTES.adminNovelDetail(novel.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param novel - Truyện được chọn để hiển thị hoặc thao tác.
     */
    edit: (novel: Novel) => router.push(withEditMode(NOVEL_ROUTES.adminNovelDetail(novel.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param novel - Truyện được chọn để hiển thị hoặc thao tác.
     */
    remove: (novel: Novel) => remove.mutateAsync(novel.id),
  };
}
