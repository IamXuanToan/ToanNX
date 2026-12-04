"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { languageKeys } from "../../../constants/query-keys";
import { SYSTEM_ROUTES } from "../../../constants/routes";
import { useDeleteLanguage } from "../../../hooks/use-delete-language";
import { useLanguages } from "../../../hooks/use-languages";
import { useUpdateLanguage } from "../../../hooks/use-update-language";
import { languageService } from "../../../services/language.service";
import type { LanguageItem } from "../../../types/language.types";

/**
 * State bảng quản lý danh mục Ngôn ngữ: tìm kiếm, lọc bật/tắt, bật/tắt nhanh,
 * thao tác hàng loạt và xem/sửa/xóa.
 *
 * @returns State bảng, query và các handler.
 */
export function useLanguageTable() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const t = useTranslations("system.languages");
  const table = useTableState({
    ordering: "sort_order",
    filterKeys: ["isActive"],
  });

  const activeRaw = table.getFilterValues("isActive")[0];
  const isActive = activeRaw === "true" ? true : activeRaw === "false" ? false : undefined;

  const query = useLanguages({
    ...table.filters,
    isActive,
  });

  const update = useUpdateLanguage();
  const remove = useDeleteLanguage();
  const bulkDelete = useMutation({
    /**
     * Thực hiện `languageService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `languageService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (ids: string[]) => languageService.bulkDelete(ids),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: languageKeys.all });
    },
  });
  const bulkStatus = useMutation({
    /**
     * Thực hiện `languageService.bulkSetActive` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `active`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.active - Cờ cho biết phần tử đang hoạt động hoặc được chọn.
     */
    mutationFn: ({ ids, active }: { ids: string[]; active: boolean }) =>
      languageService.bulkSetActive(ids, active),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: languageKeys.all });
    },
  });

  return {
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    view: (row: LanguageItem) => router.push(SYSTEM_ROUTES.languageDetail(row.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    edit: (row: LanguageItem) =>
      router.push(
        withEditMode(SYSTEM_ROUTES.languageDetail(row.id)) as Parameters<typeof router.push>[0],
      ),
    /**
     * Đổi trạng thái kích hoạt của bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     * @param nextActive - Trạng thái kích hoạt mới cần lưu.
     */
    toggleActive: async (row: LanguageItem, nextActive: boolean) => {
      await update.mutateAsync({ id: row.id, input: { isActive: nextActive } });
      toast.success(t("updated"));
    },
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    remove: async (row: LanguageItem) => {
      await remove.mutateAsync(row.id);
      toast.success(t("deleted"));
    },
    /**
     * Xóa các bản ghi đang được chọn bằng thao tác hàng loạt.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     */
    bulkRemove: async (rows: LanguageItem[]) => {
      await bulkDelete.mutateAsync(rows.map((r) => r.id));
      toast.success(t("bulkDeleted", { count: rows.length }));
    },
    /**
     * Áp dụng trạng thái mới cho các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     */
    bulkChangeStatus: async (rows: LanguageItem[], value: string) => {
      await bulkStatus.mutateAsync({
        ids: rows.map((r) => r.id),
        active: value === "true",
      });
      toast.success(t("bulkUpdated", { count: rows.length }));
    },
  };
}
