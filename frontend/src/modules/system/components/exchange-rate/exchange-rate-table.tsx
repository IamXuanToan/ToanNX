"use client";

import { useFormatter, useTranslations } from "next-intl";

import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { formatExplicitDate } from "@/shares/lib/date-time-format";

import type { ExchangeRate } from "../../types/currency.types";
import { useExchangeRateTable } from "./hooks/use-exchange-rate-table";

const SOURCES = ["VIETCOMBANK_TRANSFER_BUY", "MANUAL"] as const;

/**
 * Hiển thị bảng tỷ giá với các cột và thao tác được cấu hình.
 *
 * @param props - Quyền xóa (chỉ dòng nhập tay).
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Bảng tỷ giá.
 */
export function ExchangeRateTable({ canDelete }: { canDelete: boolean }) {
  const t = useTranslations("system.exchangeRates");
  const format = useFormatter();
  const state = useExchangeRateTable();
  const { table, query } = state;
  const columns: DataTableColumn<ExchangeRate>[] = [
    {
      id: "date",
      header: t("fields.rateDate"),
      sortKey: "rate_date",
      mobile: "title",
      /**
       * Hiển thị ô `date` của bảng tỷ giá.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng tỷ giá đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => (
        <span className="whitespace-nowrap tabular-nums">{formatExplicitDate(row.rateDate)}</span>
      ),
    },
    {
      id: "currency",
      header: t("fields.currency"),
      /**
       * Hiển thị ô `currency` của bảng tỷ giá.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng tỷ giá đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => row.currencyCode,
    },
    {
      id: "rate",
      header: t("fields.rate"),
      align: "end",
      /**
       * Hiển thị ô `rate` của bảng tỷ giá.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng tỷ giá đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => format.number(Number(row.rate)),
    },
    {
      id: "source",
      header: t("fields.source"),
      /**
       * Hiển thị ô `source` của bảng tỷ giá.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng tỷ giá đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => (
        <StatusBadge tone={row.source === "MANUAL" ? "info" : "neutral"}>
          {t(`source.${row.source}`)}
        </StatusBadge>
      ),
    },
    {
      id: "note",
      header: t("fields.note"),
      className: "md:w-full",
      hideBelow: "lg",
      /**
       * Hiển thị ô `note` của bảng tỷ giá.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng tỷ giá đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => <span className="text-muted-foreground">{row.note}</span>,
    },
  ];
  return (
    <DataTable
      tableId="system-exchange-rates"
      columns={columns}
      rows={query.data?.items}
      getRowId={(row) => row.id}
      getRowLabel={(row) => `${row.currencyCode} ${row.rateDate}`}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          <FilterSelect
            label={t("fields.currency")}
            value={table.getFilterValues("currency")}
            onValueChange={(values) => table.setFilterValues("currency", values)}
            options={state.currencyOptions}
          />
          <FilterSelect
            label={t("fields.source")}
            value={table.getFilterValues("source")}
            onValueChange={(values) => table.setFilterValues("source", values)}
            options={SOURCES.map((source) => ({ value: source, label: t(`source.${source}`) }))}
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
      onDelete={state.remove}
      can={{ delete: canDelete }}
      onBulkDelete={canDelete ? state.bulkDelete : undefined}
      canSelectRow={(row) => row.source === "MANUAL"}
      canDeleteRow={(row) => row.source === "MANUAL"}
      aria-label={t("title")}
    />
  );
}
