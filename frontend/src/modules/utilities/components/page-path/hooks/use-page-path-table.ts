"use client";

import { useRouter } from "@/i18n/navigation";
import { pickAllowedValues, useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { pageKeys, pagePathKeys } from "../../../constants/query-keys";
import { pagePathService } from "../../../services/page-path.service";
import { UTILITIES_ROUTES } from "../../../constants/routes";
import { useDeletePagePath } from "../../../hooks/use-delete-page-path";
import { usePagePaths } from "../../../hooks/use-page-paths";
import { useSetPagePathActive } from "../../../hooks/use-set-page-path-active";
import type { PagePath } from "../../../types/page-path.types";

/**
 * State bảng đường dẫn giữa: tìm, lọc bật/tắt, sắp xếp, phân trang URL, bật/tắt ở cột Trạng thái, xóa.
 *
 * @returns Truy vấn, state bảng và handler.
 */
export function usePagePathTable() {
  const router = useRouter();
  const table = useTableState({ ordering: "position", filterKeys: ["isActive"] });
  const query = usePagePaths({
    ...table.filters,
    isActive: pickAllowedValues(table.getFilterValues("isActive"), ["true", "false"] as const),
  });
  const remove = useDeletePagePath();
  const setActive = useSetPagePathActive();
  const bulk = useBulkActions<PagePath>({
    service: pagePathService,
    invalidate: [pagePathKeys.all, pageKeys.all],
  });
  return {
    bulkDelete: bulk.bulkDelete,
    /**
     * Cập nhật trạng thái kích hoạt của các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetActive: (rows: PagePath[], value: boolean) => bulk.bulkUpdate(rows, { isActive: value }),
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param path - Đường dẫn hoặc khóa truy cập tới dữ liệu cần xử lý.
     */
    view: (path: PagePath) => router.push(UTILITIES_ROUTES.pagePathDetail(path.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param path - Đường dẫn hoặc khóa truy cập tới dữ liệu cần xử lý.
     */
    edit: (path: PagePath) => router.push(withEditMode(UTILITIES_ROUTES.pagePathDetail(path.id))),
    /**
     * Cập nhật trạng thái kích hoạt của bản ghi.
     *
     * @param path - Đường dẫn hoặc khóa truy cập tới dữ liệu cần xử lý.
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     */
    setActive: (path: PagePath, isActive: boolean) => setActive.mutate({ id: path.id, isActive }),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param path - Đường dẫn hoặc khóa truy cập tới dữ liệu cần xử lý.
     */
    remove: (path: PagePath) => remove.mutateAsync(path.id),
  };
}
