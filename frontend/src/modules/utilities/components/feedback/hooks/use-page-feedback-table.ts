"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { pageFeedbackKeys } from "../../../constants/query-keys";
import { UTILITIES_ROUTES } from "../../../constants/routes";
import { useDeletePageFeedback } from "../../../hooks/use-delete-page-feedback";
import { usePageFeedbacks } from "../../../hooks/use-page-feedbacks";
import { pageFeedbackService } from "../../../services/page-feedback.service";
import type { PageFeedback, PageFeedbackStatus } from "../../../types/page-feedback.types";

/**
 * Giá trị context chia sẻ dữ liệu và thao tác góp ý trong cây component.
 */
type RouteContext = "admin" | "portal";

/**
 * State bảng góp ý / báo lỗi ẩn danh: tìm kiếm, lọc trạng thái/loại/đối tượng/chủ sở hữu (Admin),
 * cập nhật trạng thái hàng loạt, xóa hàng loạt và mở dialog cảm ơn.
 *
 * @param options - Ngữ cảnh điều hướng (Admin hoặc Portal).
 * @returns State bảng, query và các handler.
 */
export function usePageFeedbackTable(options?: { routeContext?: RouteContext }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("utilities.feedbacks");
  const [thankTarget, setThankTarget] = useState<PageFeedback | null>(null);

  const table = useTableState({
    ordering: "-created_at",
    filterKeys: ["status", "feedbackType", "targetType", "thanked", "owner"],
  });

  const thankedRaw = table.getFilterValues("thanked")[0];
  const thanked = thankedRaw === "true" ? true : thankedRaw === "false" ? false : undefined;

  const query = usePageFeedbacks({
    ...table.filters,
    status: table.getFilterValues("status"),
    feedbackType: table.getFilterValues("feedbackType"),
    targetType: table.getFilterValues("targetType"),
    owner: table.getFilterValues("owner"),
    thanked,
  });

  const remove = useDeletePageFeedback();
  const bulkDelete = useMutation({
    /**
     * Thực hiện `pageFeedbackService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `pageFeedbackService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (ids: string[]) => pageFeedbackService.bulkDelete(ids),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pageFeedbackKeys.all });
    },
  });
  const bulkStatus = useMutation({
    /**
     * Thực hiện `pageFeedbackService.bulkUpdateStatus` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `status`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
     */
    mutationFn: ({ ids, status }: { ids: string[]; status: PageFeedbackStatus }) =>
      pageFeedbackService.bulkUpdateStatus(ids, status),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pageFeedbackKeys.all });
    },
  });

  /**
   * Chọn route đích tương ứng tài nguyên hoặc hành động hiện tại.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Route chi tiết phản hồi theo tùy chọn detailRoute, dùng route Admin mặc định nếu không được cung cấp.
   */
  const getTargetRoute = (id: string) =>
    options?.routeContext === "portal"
      ? { pathname: "/portal/feedbacks/[id]" as const, params: { id } }
      : UTILITIES_ROUTES.pageFeedbackDetail(id);

  return {
    table,
    query,
    thankTarget,
    setThankTarget,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    view: (row: PageFeedback) =>
      router.push(getTargetRoute(row.id) as Parameters<typeof router.push>[0]),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    edit: (row: PageFeedback) => {
      const route = getTargetRoute(row.id);
      router.push(withEditMode(route) as Parameters<typeof router.push>[0]);
    },
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    remove: async (row: PageFeedback) => {
      await remove.mutateAsync(row.id);
      toast.success(t("deleted"));
    },
    /**
     * Xóa các bản ghi đang được chọn bằng thao tác hàng loạt.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     */
    bulkRemove: async (rows: PageFeedback[]) => {
      await bulkDelete.mutateAsync(rows.map((r) => r.id));
      toast.success(t("bulkDeleted", { count: rows.length }));
    },
    /**
     * Áp dụng trạng thái mới cho các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
     */
    bulkChangeStatus: async (rows: PageFeedback[], status: string) => {
      await bulkStatus.mutateAsync({
        ids: rows.map((r) => r.id),
        status: status as PageFeedbackStatus,
      });
      toast.success(t("bulkUpdated", { count: rows.length }));
    },
  };
}
