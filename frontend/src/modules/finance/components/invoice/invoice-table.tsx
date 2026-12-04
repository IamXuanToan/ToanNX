"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { formatExplicitDate } from "@/shares/lib/date-time-format";
import { formatOwnerDisplayName, formatOwnerDisplayTooltip } from "@/shares/lib/user-display";

import { DOC_TYPES } from "../../constants/finance-enums";
import { useFinanceRoutes } from "../../hooks/use-finance-routes";
import type { Invoice } from "../../types/invoice.types";
import { useInvoiceTable } from "./hooks/use-invoice-table";
import { MoneyText } from "../income/money-text";

/**
 * Hiển thị bảng chứng từ với các cột và thao tác được cấu hình.
 *
 * @param props - Quyền sửa/xóa.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Bảng hóa đơn / chứng từ.
 */
export function InvoiceTable({ canUpdate, canDelete }: { canUpdate: boolean; canDelete: boolean }) {
  const t = useTranslations("finance.invoices");
  const routes = useFinanceRoutes();
  const state = useInvoiceTable();
  const { table, query } = state;
  const columns: DataTableColumn<Invoice>[] = [
    {
      id: "issuer",
      header: t("fields.issuer"),
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị ô `issuer` của bảng chứng từ.
       *
       * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
       * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (invoice) => (
        <Link
          href={routes.invoiceDetail(invoice.id)}
          className="hover:text-primary font-medium underline-offset-4 hover:underline"
        >
          {invoice.issuer}
          {invoice.number ? (
            <span className="text-muted-foreground"> · {invoice.number}</span>
          ) : null}
        </Link>
      ),
    },
    {
      id: "docType",
      header: t("fields.docType"),
      /**
       * Hiển thị ô `docType` của bảng chứng từ.
       *
       * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
       * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (invoice) => invoice.docTypeRef?.name || t(`docType.${invoice.docType}`),
    },
    {
      id: "issuedOn",
      header: t("fields.issuedOn"),
      sortKey: "issued_on",
      /**
       * Hiển thị ô `issuedOn` của bảng chứng từ.
       *
       * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
       * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (invoice) => (
        <span className="whitespace-nowrap tabular-nums">
          {formatExplicitDate(invoice.issuedOn)}
        </span>
      ),
    },
    {
      id: "platform",
      header: t("fields.platform"),
      hideBelow: "lg",
      /**
       * Hiển thị ô `platform` của bảng chứng từ.
       *
       * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
       * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (invoice) => invoice.platformName ?? "—",
    },
    ...(state.canManageAll
      ? [
          {
            id: "owner",
            header: t("fields.owner"),
            hideBelow: "xl" as const,
            /**
             * Hiển thị ô `owner` của bảng chứng từ.
             *
             * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
             * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
             */
            cell: (invoice: Invoice) => {
              const ownerLabel = formatOwnerDisplayName(invoice);
              return (
                <AppTooltip content={formatOwnerDisplayTooltip(invoice)}>
                  <span className="text-muted-foreground block max-w-44 truncate">
                    {ownerLabel || "—"}
                  </span>
                </AppTooltip>
              );
            },
          },
        ]
      : []),
    {
      id: "amount",
      header: t("fields.originalAmount"),
      align: "end",
      /**
       * Hiển thị ô `amount` của bảng chứng từ.
       *
       * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
       * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (invoice) => (
        <MoneyText
          value={invoice.originalAmount}
          currency={invoice.currencyCode}
          decimals={invoice.currencyDecimalPlaces}
        />
      ),
    },
    {
      id: "tax",
      header: t("fields.originalTaxAmount"),
      align: "end",
      hideBelow: "lg",
      /**
       * Hiển thị ô `tax` của bảng chứng từ.
       *
       * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
       * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (invoice) => (
        <MoneyText
          value={invoice.originalTaxAmount}
          currency={invoice.currencyCode}
          decimals={invoice.currencyDecimalPlaces}
        />
      ),
    },
    {
      id: "links",
      header: t("fields.links"),
      align: "end",
      hideBelow: "xl",
      /**
       * Hiển thị ô `links` của bảng chứng từ.
       *
       * @param invoice - Chứng từ được chọn để xem, sửa hoặc xóa.
       * @returns Nội dung ô bảng chứng từ đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (invoice) => `${invoice.incomeIds.length} · ${invoice.attachments.length}`,
    },
  ];
  return (
    <DataTable
      tableId="finance-invoices"
      columns={columns}
      rows={query.data?.items}
      getRowId={(invoice) => invoice.id}
      getRowLabel={(invoice) => invoice.issuer}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          {state.canFilterOwner ? (
            <FilterSelect
              label={t("fields.owner")}
              value={table.getFilterValues("owner")}
              onValueChange={(values) => table.setFilterValues("owner", values)}
              options={state.ownerOptions}
            />
          ) : null}
          <FilterSelect
            label={t("filters.year")}
            value={table.getFilterValues("year")}
            onValueChange={(values) => table.setFilterValues("year", values.slice(-1))}
            options={state.yearOptions}
          />
          <FilterSelect
            label={t("fields.docType")}
            value={table.getFilterValues("docType")}
            onValueChange={(values) => table.setFilterValues("docType", values)}
            options={[
              ...DOC_TYPES.map((type) => ({ value: type, label: t(`docType.${type}`) })),
              ...state.typeOptions,
            ]}
          />
          <FilterSelect
            label={t("fields.platform")}
            value={table.getFilterValues("platform")}
            onValueChange={(values) => table.setFilterValues("platform", values)}
            options={state.platformOptions}
          />
        </>
      }
      ordering={table.ordering}
      onOrderingChange={table.onOrderingChange}
      isLoading={query.isPending}
      isFetching={query.isFetching && !query.isPending}
      error={
        query.isError
          ? {
              /**
               * Thực hiện lại thao tác tải dữ liệu khi người dùng yêu cầu thử lại.
               *
               * @returns Promise kết quả React Query của lần tải lại danh sách, gồm dữ liệu và trạng thái lỗi/tải sau request.
               */
              onRetry: () => query.refetch(),
            }
          : null
      }
      empty={{ title: t("empty") }}
      onReload={() => query.refetch()}
      pagination={
        query.data
          ? {
              value: query.data.pagination,
              onPageChange: table.onPageChange,
              onPageSizeChange: table.onPageSizeChange,
            }
          : undefined
      }
      onView={state.view}
      onEdit={state.edit}
      onDelete={state.remove}
      can={{ update: canUpdate, delete: canDelete }}
      onBulkDelete={canDelete ? state.bulkDelete : undefined}
      aria-label={t("title")}
    />
  );
}
