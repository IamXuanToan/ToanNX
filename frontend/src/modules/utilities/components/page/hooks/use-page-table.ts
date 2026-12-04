"use client";

import { useRouter } from "@/i18n/navigation";
import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { pickAllowedValues, useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { UTILITIES_ROUTES } from "../../../constants/routes";
import { useBulkDeletePages } from "../../../hooks/use-bulk-delete-pages";
import { useBulkSetPageStatus } from "../../../hooks/use-bulk-set-page-status";
import { useDeletePage } from "../../../hooks/use-delete-page";
import { useDuplicatePage } from "../../../hooks/use-duplicate-page";
import { usePagePathOptions } from "../../../hooks/use-page-path-options";
import { usePages } from "../../../hooks/use-pages";
import { PAGE_STATUSES, PAGE_TYPES, type Page, type PageStatus } from "../../../types/page.types";

/**
 * Hợp đồng hàm dựng đường dẫn chi tiết từ định danh bản ghi.
 */
type DetailRouteFn = (id: string) => { pathname: string; params: Record<string, string> };

/**
 * State bảng trang: tìm kiếm, lọc theo trạng thái, đường dẫn giữa và loại trang (Affiliate, Bio, Donation...),
 * sắp xếp, phân trang URL, xóa, nhân bản, đổi trạng thái hàng loạt. Hỗ trợ tùy biến detailRoute và ownerOnly cho Client Portal.
 *
 * @param options - Tùy chọn lọc chủ sở hữu và hàm sinh route chi tiết.
 * @returns Truy vấn, danh mục đường dẫn, state bảng và handler.
 */
export function usePageTable(options?: {
  ownerOnly?: boolean;
  ownerId?: string;
  detailRoute?: DetailRouteFn;
}) {
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();
  const effectiveOwnerId =
    options?.ownerId ?? (options?.ownerOnly ? currentUser?.user.id : undefined);

  const table = useTableState({
    ordering: "-created_at",
    filterKeys: ["status", "path", "pageType"],
  });
  const paths = usePagePathOptions();
  const path = table.getFilterValues("path");
  const query = usePages({
    ...table.filters,
    status: pickAllowedValues(table.getFilterValues("status"), PAGE_STATUSES),
    pageType: pickAllowedValues(table.getFilterValues("pageType"), PAGE_TYPES),
    path: path.length ? path : undefined,
    owner: effectiveOwnerId ? [effectiveOwnerId] : undefined,
  });
  const remove = useDeletePage();
  const duplicate = useDuplicatePage();
  const bulkStatus = useBulkSetPageStatus();
  const bulkDelete = useBulkDeletePages();
  /**
   * Lấy các định danh bản ghi từ danh sách được chọn.
   *
   * @param pages - Các trang tùy chỉnh được chọn để xử lý hàng loạt.
   * @returns ID của các trang được truyền vào, giữ nguyên thứ tự danh sách.
   */
  const ids = (pages: Page[]) => pages.map((page) => page.id);

  /**
   * Chọn route đích tương ứng tài nguyên hoặc hành động hiện tại.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Route chi tiết trang từ options.detailRoute nếu có, nếu không dùng UTILITIES_ROUTES.pageDetail.
   */
  const getTargetRoute = (id: string) =>
    (options?.detailRoute
      ? options.detailRoute(id)
      : UTILITIES_ROUTES.pageDetail(id)) as Parameters<typeof router.push>[0];

  return {
    table,
    query,
    paths,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
     */
    view: (page: Page) => router.push(getTargetRoute(page.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
     */
    edit: (page: Page) => {
      const route = options?.detailRoute
        ? options.detailRoute(page.id)
        : UTILITIES_ROUTES.pageDetail(page.id);
      router.push(withEditMode(route) as Parameters<typeof router.push>[0]);
    },
    /**
     * Tạo bản sao phần tử hiện tại và bổ sung vào danh sách.
     *
     * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
     */
    duplicate: async (page: Page) => {
      const copy = await duplicate.mutateAsync(page.id);
      router.push(getTargetRoute(copy.id));
    },
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
     */
    remove: (page: Page) => remove.mutateAsync(page.id),
    /**
     * Cập nhật trạng thái cho các bản ghi được chọn.
     *
     * @param pages - Các trang tùy chỉnh được chọn để xử lý hàng loạt.
     * @param status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetStatus: (pages: Page[], status: PageStatus) =>
      bulkStatus.mutateAsync({ ids: ids(pages), status }),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param pages - Các trang tùy chỉnh được chọn để xử lý hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (pages: Page[]) => bulkDelete.mutateAsync(ids(pages)),
  };
}
