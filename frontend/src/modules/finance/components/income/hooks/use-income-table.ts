"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { useFinanceRoutes } from "../../../hooks/use-finance-routes";
import { useBulkDeleteIncomes } from "../../../hooks/use-bulk-delete-incomes";
import { useDeleteIncome } from "../../../hooks/use-delete-income";
import { useExportIncomes } from "../../../hooks/use-export-incomes";
import { useIncomes } from "../../../hooks/use-incomes";
import { useOwnerFilterOptions } from "../../../hooks/use-owner-filter-options";
import { usePlatformOptions } from "../../../hooks/use-platform-options";
import { useRecalculateIncomeTax } from "../../../hooks/use-recalculate-income-tax";
import { useReclassifyIncomes } from "../../../hooks/use-reclassify-incomes";
import { INCOME_PERMISSIONS } from "../../../permissions/income-permission";
import type { Income, IncomeFilters } from "../../../types/income.types";

const FILTER_KEYS = [
  "owner",
  "platform",
  "taxStatus",
  "source",
  "currency",
  "needsReview",
  "hasInvoice",
  "year",
  "month",
] as const;

const PORTAL_FILTER_KEYS = FILTER_KEYS.filter((key) => key !== "owner");

/**
 * State bảng giao dịch: lọc theo nền tảng/trạng thái thuế/nguồn/tiền tệ/cần xử lý/có chứng từ, năm/tháng
 * (báo cáo truyền sẵn `scope`), thao tác hàng loạt nhận diện lại, tính lại khấu trừ, xóa.
 * Trong Client Portal luôn ẩn bộ lọc/cột người dùng và khóa truy vấn + CSV export theo `personalOwnerId`.
 *
 * @param scope - Bộ lọc cố định (báo cáo năm/tháng).
 * @returns Truy vấn, state bảng, handler.
 */
export function useIncomeTable(scope: IncomeFilters = {}) {
  const router = useRouter();
  const routes = useFinanceRoutes();
  const ownerFilter = useOwnerFilterOptions(INCOME_PERMISSIONS.manageAll);
  const table = useTableState({
    ordering: "-received_at",
    filterKeys: ownerFilter.isPortal ? PORTAL_FILTER_KEYS : FILTER_KEYS,
  });
  const extra = table.extraFilters;
  const filters: IncomeFilters = {
    ...table.filters,
    platform: extra.platform,
    taxStatus: extra.taxStatus,
    source: extra.source,
    currency: extra.currency,
    needsReview: extra.needsReview ? extra.needsReview === "true" : undefined,
    hasInvoice: extra.hasInvoice ? extra.hasInvoice === "true" : undefined,
    year: extra.year ? Number(extra.year) : undefined,
    month: extra.month ? Number(extra.month) : undefined,
    ...scope,
    owner: ownerFilter.isPortal
      ? (ownerFilter.personalOwnerId ?? undefined)
      : (scope.owner ?? extra.owner),
  };
  const query = useIncomes(filters, { enabled: ownerFilter.scopeReady });
  const platforms = usePlatformOptions();
  const remove = useDeleteIncome();
  const bulkDelete = useBulkDeleteIncomes();
  const reclassify = useReclassifyIncomes();
  const recalculate = useRecalculateIncomeTax();
  const exportCsv = useExportIncomes();
  /**
   * Chuyển lựa chọn bảng thành ID cho các action hàng loạt.
   *
   * @param rows - Các dòng được chọn.
   * @returns ID giữ nguyên thứ tự dòng.
   */
  const ids = (rows: Income[]) => rows.map((row) => row.id);
  return {
    table,
    query,
    filters,
    isExporting: exportCsv.isPending,
    canExport: ownerFilter.scopeReady,
    /** Tải CSV theo snapshot bộ lọc hiện tại, kể cả owner cá nhân đã khóa trong Portal. */
    exportCsv: () => exportCsv.mutate(filters),
    canManageAll: ownerFilter.canManageAll,
    canFilterOwner: ownerFilter.canFilterOwner,
    ownerOptions: ownerFilter.ownerOptions,
    yearOptions: Array.from({ length: 6 }, (_, index) => {
      const value = String(getSystemCalendarDate().getFullYear() - index);
      return { value, label: value };
    }),
    platformOptions: (platforms.data ?? []).map((platform) => ({
      value: platform.id,
      label: platform.name,
    })),
    /**
     * Mở trang xem giao dịch.
     *
     * @param income - Dòng cần xem.
     */
    view: (income: Income) => router.push(routes.incomeDetail(income.id)),
    /**
     * Mở trang giao dịch ở chế độ sửa.
     *
     * @param income - Dòng cần sửa.
     */
    edit: (income: Income) => router.push(withEditMode(routes.incomeDetail(income.id))),
    /**
     * Xóa dòng đã xác nhận.
     *
     * @param income - Dòng cần xóa.
     * @returns Promise hoàn tất xóa.
     */
    remove: (income: Income) => remove.mutateAsync(income.id),
    /**
     * Xóa cả nhóm đã chọn.
     *
     * @param rows - Các dòng cần xóa.
     * @returns Số dòng đã xóa.
     */
    bulkDelete: (rows: Income[]) => bulkDelete.mutateAsync(ids(rows)),
    /**
     * Nhận diện lại nhóm đã chọn.
     *
     * @param rows - Các dòng cần nhận diện.
     * @returns Số dòng thay đổi.
     */
    reclassify: (rows: Income[]) => reclassify.mutateAsync(ids(rows)),
    /**
     * Tính lại khấu trừ của nhóm.
     *
     * @param rows - Các dòng cần tính lại.
     * @returns Số dòng thay đổi.
     */
    recalculate: (rows: Income[]) => recalculate.mutateAsync({ ids: ids(rows) }),
  };
}
