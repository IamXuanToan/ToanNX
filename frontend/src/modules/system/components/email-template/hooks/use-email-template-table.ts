"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { emailTemplateKeys } from "../../../constants/query-keys";
import { SYSTEM_ROUTES } from "../../../constants/routes";
import { useDeleteEmailTemplate } from "../../../hooks/use-delete-email-template";
import { useDuplicateEmailTemplate } from "../../../hooks/use-duplicate-email-template";
import { useEmailTemplates } from "../../../hooks/use-email-templates";
import { emailTemplateService } from "../../../services/email-template.service";
import type { EmailTemplate } from "../../../types/email-template.types";

/**
 * Giá trị context chia sẻ dữ liệu và thao tác mẫu email trong cây component.
 */
type RouteContext = "admin" | "portal";

/**
 * State bảng mẫu email: tìm kiếm, lọc phạm vi/nhóm/trạng thái/ngôn ngữ, phân trang URL,
 * xem/sửa/xóa, nhân bản sang bản cá nhân và xóa hàng loạt.
 *
 * @param options - Ngữ cảnh điều hướng (Admin hoặc Portal).
 * @returns State bảng, query và các handler thao tác.
 */
export function useEmailTemplateTable(options?: { routeContext?: RouteContext }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("system.emailTemplates");
  const table = useTableState({
    ordering: "-updated_at",
    filterKeys: ["scope", "category", "status", "locale"],
  });

  const query = useEmailTemplates({
    ...table.filters,
    scope: table.getFilterValues("scope"),
    category: table.getFilterValues("category"),
    status: table.getFilterValues("status"),
    locale: table.getFilterValues("locale"),
    portalOnly: options?.routeContext === "portal" ? true : undefined,
  });

  const remove = useDeleteEmailTemplate();
  const duplicate = useDuplicateEmailTemplate();
  const bulkDelete = useMutation({
    /**
     * Thực hiện `emailTemplateService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `emailTemplateService.bulkDelete`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    mutationFn: (ids: string[]) => emailTemplateService.bulkDelete(ids),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.all });
    },
  });

  /**
   * Chọn route đích tương ứng tài nguyên hoặc hành động hiện tại.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Route chi tiết mẫu email theo tùy chọn detailRoute, dùng route Admin mặc định nếu không được cung cấp.
   */
  const getTargetRoute = (id: string) =>
    options?.routeContext === "portal"
      ? { pathname: "/portal/email-templates/[id]" as const, params: { id } }
      : SYSTEM_ROUTES.emailTemplateDetail(id);

  return {
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    view: (row: EmailTemplate) =>
      router.push(getTargetRoute(row.id) as Parameters<typeof router.push>[0]),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    edit: (row: EmailTemplate) => {
      const route = getTargetRoute(row.id);
      router.push(withEditMode(route) as Parameters<typeof router.push>[0]);
    },
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    remove: async (row: EmailTemplate) => {
      await remove.mutateAsync(row.id);
      toast.success(t("deleted"));
    },
    /**
     * Xóa các bản ghi đang được chọn bằng thao tác hàng loạt.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     */
    bulkRemove: async (rows: EmailTemplate[]) => {
      await bulkDelete.mutateAsync(rows.map((r) => r.id));
      toast.success(t("bulkDeleted", { count: rows.length }));
    },
    /**
     * Tạo bản sao của bản ghi được chọn và cập nhật danh sách.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    duplicateRow: async (row: EmailTemplate) => {
      const copy = await duplicate.mutateAsync(row.id);
      toast.success(t("duplicated"));
      router.push(withEditMode(getTargetRoute(copy.id)) as Parameters<typeof router.push>[0]);
    },
    isMutating: remove.isPending || bulkDelete.isPending || duplicate.isPending,
  };
}
