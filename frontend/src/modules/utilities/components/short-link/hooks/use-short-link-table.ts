"use client";

import { useRouter } from "@/i18n/navigation";
import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { pickAllowedValues, useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { UTILITIES_ROUTES } from "../../../constants/routes";
import { useBulkDeleteShortLinks } from "../../../hooks/use-bulk-delete-short-links";
import { useBulkSetShortLinkStatus } from "../../../hooks/use-bulk-set-short-link-status";
import { useDeleteShortLink } from "../../../hooks/use-delete-short-link";
import { useShortLinks } from "../../../hooks/use-short-links";
import {
  SHORT_LINK_FILTER_STATUSES,
  type ShortLink,
  type ShortLinkStatus,
} from "../../../types/short-link.types";

/**
 * Hợp đồng hàm dựng đường dẫn chi tiết từ định danh bản ghi.
 */
type DetailRouteFn = (id: string) => { pathname: string; params: Record<string, string> };

/**
 * State bảng link rút gọn: tìm, lọc trạng thái (gồm EXPIRED), sắp xếp, phân trang URL,
 * bật/tắt ở cột Trạng thái, xóa, thao tác hàng loạt. Hỗ trợ tùy biến detailRoute và ownerOnly cho Client Portal.
 *
 * @param options - Tùy chọn lọc chủ sở hữu và hàm sinh route chi tiết.
 * @returns Truy vấn, state bảng và handler.
 */
export function useShortLinkTable(options?: {
  ownerOnly?: boolean;
  ownerId?: string;
  detailRoute?: DetailRouteFn;
}) {
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();
  const effectiveOwnerId =
    options?.ownerId ?? (options?.ownerOnly ? currentUser?.user.id : undefined);

  const table = useTableState({ ordering: "-created_at", filterKeys: ["status"] });
  const query = useShortLinks({
    ...table.filters,
    status: pickAllowedValues(table.getFilterValues("status"), SHORT_LINK_FILTER_STATUSES),
    owner: effectiveOwnerId ? [effectiveOwnerId] : undefined,
  });
  const remove = useDeleteShortLink();
  const bulkStatus = useBulkSetShortLinkStatus();
  const bulkDelete = useBulkDeleteShortLinks();
  /**
   * Lấy các định danh bản ghi từ danh sách được chọn.
   *
   * @param links - Các liên kết nguồn cần hiển thị hoặc cập nhật.
   * @returns ID của các link được truyền vào, giữ nguyên thứ tự danh sách.
   */
  const ids = (links: ShortLink[]) => links.map((link) => link.id);

  /**
   * Chọn route đích tương ứng tài nguyên hoặc hành động hiện tại.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Route chi tiết link từ options.detailRoute nếu có, nếu không dùng route link mặc định.
   */
  const getTargetRoute = (id: string) =>
    (options?.detailRoute
      ? options.detailRoute(id)
      : UTILITIES_ROUTES.shortLinkDetail(id)) as Parameters<typeof router.push>[0];

  return {
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param link - Link rút gọn hoặc liên kết đang được hiển thị.
     */
    view: (link: ShortLink) => router.push(getTargetRoute(link.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param link - Link rút gọn hoặc liên kết đang được hiển thị.
     */
    edit: (link: ShortLink) => {
      const route = options?.detailRoute
        ? options.detailRoute(link.id)
        : UTILITIES_ROUTES.shortLinkDetail(link.id);
      router.push(withEditMode(route) as Parameters<typeof router.push>[0]);
    },
    /**
     * Cập nhật trạng thái bản ghi cho link rút gọn.
     *
     * @param link - Link rút gọn hoặc liên kết đang được hiển thị.
     * @param status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
     */
    setStatus: (link: ShortLink, status: ShortLinkStatus) =>
      bulkStatus.mutate({ ids: [link.id], status }),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param link - Link rút gọn hoặc liên kết đang được hiển thị.
     */
    remove: (link: ShortLink) => remove.mutateAsync(link.id),
    /**
     * Cập nhật trạng thái cho các bản ghi được chọn.
     *
     * @param links - Các liên kết nguồn cần hiển thị hoặc cập nhật.
     * @param status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetStatus: (links: ShortLink[], status: ShortLinkStatus) =>
      bulkStatus.mutateAsync({ ids: ids(links), status }),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param links - Các liên kết nguồn cần hiển thị hoặc cập nhật.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (links: ShortLink[]) => bulkDelete.mutateAsync(ids(links)),
  };
}
