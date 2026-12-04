"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { useInvoiceTypes } from "../../../hooks/use-invoice-types";
import { INVOICE_TYPE_PERMISSIONS } from "../../../permissions/invoice-type-permission";
import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { useFinanceRoutes } from "../../../hooks/use-finance-routes";
import { useBulkDeleteInvoices } from "../../../hooks/use-bulk-delete-invoices";
import { useDeleteInvoice } from "../../../hooks/use-delete-invoice";
import { useInvoices } from "../../../hooks/use-invoices";
import { useOwnerFilterOptions } from "../../../hooks/use-owner-filter-options";
import { usePlatformOptions } from "../../../hooks/use-platform-options";
import { INVOICE_PERMISSIONS } from "../../../permissions/invoice-permission";
import type { Invoice } from "../../../types/invoice.types";

const ADMIN_FILTER_KEYS = ["owner", "year", "docType", "platform"] as const;
const PORTAL_FILTER_KEYS = ["year", "docType", "platform"] as const;

/**
 * Ghép bộ lọc, dữ liệu, phân trang và các thao tác của bảng chứng từ.
 *
 * @returns State bảng hóa đơn (lọc người dùng, năm, loại, nền tảng; Portal khóa theo user hiện tại).
 */
export function useInvoiceTable() {
  const router = useRouter();
  const routes = useFinanceRoutes();
  const ownerFilter = useOwnerFilterOptions(INVOICE_PERMISSIONS.manageAll);
  const table = useTableState({
    ordering: "-issued_on",
    filterKeys: ownerFilter.isPortal ? PORTAL_FILTER_KEYS : ADMIN_FILTER_KEYS,
  });
  const query = useInvoices(
    {
      ...table.filters,
      owner: ownerFilter.isPortal
        ? (ownerFilter.personalOwnerId ?? undefined)
        : table.extraFilters.owner,
      year: table.extraFilters.year ? Number(table.extraFilters.year) : undefined,
      docType: table.extraFilters.docType,
      platform: table.extraFilters.platform,
    },
    { enabled: ownerFilter.scopeReady },
  );
  const platforms = usePlatformOptions();
  const canReadTypes = usePermission(INVOICE_TYPE_PERMISSIONS.read);
  const types = useInvoiceTypes({}, canReadTypes);
  const remove = useDeleteInvoice();
  const bulkDelete = useBulkDeleteInvoices();
  return {
    table,
    typeOptions: (types.data ?? []).map((entry) => ({ value: entry.id, label: entry.name })),
    query,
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
     * Mở trang xem bản ghi được chọn.
     *
     * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
     */
    view: (invoice: Invoice) => router.push(routes.invoiceDetail(invoice.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
     */
    edit: (invoice: Invoice) => router.push(withEditMode(routes.invoiceDetail(invoice.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
     */
    remove: (invoice: Invoice) => remove.mutateAsync(invoice.id),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (rows: Invoice[]) => bulkDelete.mutateAsync(rows.map((row) => row.id)),
  };
}
