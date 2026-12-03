"use client";

import { Calculator, Download, Loader2, ScanSearch } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Button } from "@/shares/components/ui/button";
import { DEFAULT_CURRENCY } from "@/shares/constants/currency";
import { formatOwnerDisplayName, formatOwnerDisplayTooltip } from "@/shares/lib/user-display";

import { INCOME_SOURCES, TAX_STATUSES } from "../../constants/finance-enums";
import { useFinanceRoutes } from "../../hooks/use-finance-routes";
import type { Income, IncomeFilters } from "../../types/income.types";
import { useIncomeTable } from "./hooks/use-income-table";
import { MoneyText } from "./money-text";
import { TaxStatusBadge } from "./tax-status-badge";

/**
 * Bảng giao dịch thu nhập: ngày, nền tảng, nội dung, số gốc + tỷ giá, VNĐ, khấu trừ (%/tiền thuế), trạng
 * thái, chứng từ; hàng loạt nhận diện lại / tính lại khấu trừ / xóa; xuất CSV.
 *
 * @param props - Quyền, bộ lọc cố định (báo cáo).
 * @param props.canUpdate - Cho phép sửa và thao tác hàng loạt cần quyền update.
 * @param props.canDelete - Cho phép xóa một/nhiều dòng; thiếu quyền vẫn giữ nút dòng ở trạng thái khóa.
 * @param props.scope - Bộ lọc cố định của báo cáo, ưu tiên hơn bộ lọc URL; Portal luôn khóa owner cá nhân.
 * @param props.tableId - ID lưu cấu hình cột bảng, mặc định finance-incomes. Mặc định `"finance-incomes"`.
 * @returns Bảng.
 */
export function IncomeTable({
  canUpdate,
  canDelete,
  scope,
  tableId = "finance-incomes",
}: {
  /** Cho phép sửa và thao tác hàng loạt cần quyền update. */
  canUpdate: boolean;
  /** Cho phép xóa một/nhiều dòng; thiếu quyền vẫn giữ nút dòng ở trạng thái khóa. */
  canDelete: boolean;
  /** Bộ lọc cố định của báo cáo, ưu tiên hơn bộ lọc URL; Portal luôn khóa owner cá nhân. */
  scope?: IncomeFilters;
  /** ID lưu cấu hình cột bảng, mặc định finance-incomes. */
  tableId?: string;
}) {
  const t = useTranslations("finance.incomes");
  const tTax = useTranslations("finance.taxStatus");
  const routes = useFinanceRoutes();
  const state = useIncomeTable(scope);
  const { table, query } = state;
  const columns: DataTableColumn<Income>[] = [
    {
      id: "receivedAt",
      header: t("fields.receivedAt"),
      sortKey: "received_at",
      mobile: "title",
      /**
       * Hiển thị thời gian và link chi tiết.
       *
       * @param income - Thu nhập của dòng.
       * @returns Liên kết xem.
       */
      cell: (income) => (
        <Link
          href={routes.incomeDetail(income.id)}
          className="hover:text-primary font-medium underline-offset-4 hover:underline"
        >
          <TimestampText value={income.receivedAt} />
        </Link>
      ),
    },
    {
      id: "platform",
      header: t("fields.platform"),
      /**
       * Hiển thị nền tảng hoặc trạng thái chưa nhận diện.
       *
       * @param income - Thu nhập của dòng.
       * @returns Tên hoặc badge.
       */
      cell: (income) =>
        income.platformName ?? <StatusBadge tone="warning">{tTax("UNCLASSIFIED")}</StatusBadge>,
    },
    ...(state.canManageAll
      ? [
          {
            id: "owner",
            header: t("fields.owner"),
            hideBelow: "xl" as const,
            /**
             * Hiển thị tên chủ sở hữu thống nhất.
             *
             * @param income - Thu nhập của dòng.
             * @returns Tên và tooltip.
             */
            cell: (income: Income) => {
              const ownerLabel = formatOwnerDisplayName(income);
              return (
                <AppTooltip content={formatOwnerDisplayTooltip(income)}>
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
      id: "content",
      header: t("fields.content"),
      className: "md:w-full",
      hideBelow: "lg",
      /**
       * Rút gọn nội dung và giữ toàn văn trong tooltip.
       *
       * @param income - Thu nhập của dòng.
       * @returns Nội dung.
       */
      cell: (income) => (
        <AppTooltip content={income.content}>
          <span className="text-muted-foreground block max-w-80 truncate">{income.content}</span>
        </AppTooltip>
      ),
    },
    {
      id: "original",
      header: t("fields.originalAmount"),
      align: "end",
      hideBelow: "xl",
      /**
       * Hiển thị tiền gốc và tỷ giá khi khác tiền mặc định.
       *
       * @param income - Thu nhập của dòng.
       * @returns Tiền và tooltip tỷ giá.
       */
      cell: (income) =>
        income.currencyCode === DEFAULT_CURRENCY ? (
          <span className="text-muted-foreground">—</span>
        ) : (
          <AppTooltip
            content={t("rateTooltip", {
              rate: Number(income.exchangeRate),
              source: t(`rateSource.${income.rateSource}`),
            })}
          >
            <span>
              <MoneyText
                value={income.originalAmount}
                currency={income.currencyCode}
                decimals={income.currencyDecimalPlaces}
              />
            </span>
          </AppTooltip>
        ),
    },
    {
      id: "amount",
      header: t("fields.amount"),
      sortKey: "amount",
      align: "end",
      /**
       * Hiển thị tiền quy đổi hoặc trạng thái chưa rõ số tiền.
       *
       * @param income - Thu nhập của dòng.
       * @returns Tiền hoặc badge.
       */
      cell: (income) =>
        income.amountStatus === "UNKNOWN" ? (
          <StatusBadge tone="warning">{t("unknownAmount")}</StatusBadge>
        ) : (
          <MoneyText value={income.amount} className="font-medium" />
        ),
    },
    {
      id: "taxAmount",
      header: t("fields.taxAmount"),
      align: "end",
      /**
       * Hiển thị thuế đã khấu trừ.
       *
       * @param income - Thu nhập của dòng.
       * @returns Tiền thuế hoặc ký hiệu không có.
       */
      cell: (income) => <MoneyText value={income.taxWithheld ? income.taxAmount : null} />,
    },
    {
      id: "taxStatus",
      header: t("fields.taxStatus"),
      /**
       * Ghép trạng thái thuế, thuế nhập tay và chứng từ.
       *
       * @param income - Thu nhập của dòng.
       * @returns Nhóm badge.
       */
      cell: (income) => (
        <span className="flex flex-wrap gap-1">
          <TaxStatusBadge status={income.taxStatus} rate={income.taxRate} />
          {income.isTaxManual ? <StatusBadge tone="info">{t("manualTax")}</StatusBadge> : null}
          {income.invoiceIds.length ? (
            <StatusBadge tone="neutral">{t("hasInvoice")}</StatusBadge>
          ) : null}
        </span>
      ),
    },
  ];
  return (
    <DataTable
      tableId={tableId}
      columns={columns}
      rows={query.data?.items}
      getRowId={(income) => income.id}
      getRowLabel={(income) => income.content || income.receivedDate}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          {state.canFilterOwner && !scope?.owner ? (
            <FilterSelect
              label={t("fields.owner")}
              value={table.getFilterValues("owner")}
              onValueChange={(values) => table.setFilterValues("owner", values)}
              options={state.ownerOptions}
            />
          ) : null}
          {!scope?.year ? (
            <FilterSelect
              label={t("filters.year")}
              value={table.getFilterValues("year")}
              onValueChange={(values) => table.setFilterValues("year", values.slice(-1))}
              options={state.yearOptions}
            />
          ) : null}
          <FilterSelect
            label={t("fields.platform")}
            value={table.getFilterValues("platform")}
            onValueChange={(values) => table.setFilterValues("platform", values)}
            options={state.platformOptions}
          />
          <FilterSelect
            label={t("fields.taxStatus")}
            value={table.getFilterValues("taxStatus")}
            onValueChange={(values) => table.setFilterValues("taxStatus", values)}
            options={TAX_STATUSES.map((status) => ({ value: status, label: tTax(status) }))}
          />
          <FilterSelect
            label={t("fields.source")}
            value={table.getFilterValues("source")}
            onValueChange={(values) => table.setFilterValues("source", values)}
            options={INCOME_SOURCES.map((source) => ({
              value: source,
              label: t(`source.${source}`),
            }))}
          />
          <FilterSelect
            label={t("filters.review")}
            value={table.getFilterValues("needsReview")}
            onValueChange={(values) => table.setFilterValues("needsReview", values.slice(-1))}
            options={[{ value: "true", label: t("filters.needsReview") }]}
          />
          <FilterSelect
            label={t("filters.invoice")}
            value={table.getFilterValues("hasInvoice")}
            onValueChange={(values) => table.setFilterValues("hasInvoice", values.slice(-1))}
            options={[
              { value: "true", label: t("filters.withInvoice") },
              { value: "false", label: t("filters.withoutInvoice") },
            ]}
          />
        </>
      }
      toolbar={
        <Button
          type="button"
          variant="outline"
          onClick={state.exportCsv}
          disabled={state.isExporting || !state.canExport}
          aria-busy={state.isExporting}
        >
          {state.isExporting ? (
            <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
          ) : (
            <Download aria-hidden="true" />
          )}
          {t("actions.export")}
        </Button>
      }
      ordering={table.ordering}
      onOrderingChange={table.onOrderingChange}
      isLoading={query.isPending}
      isFetching={query.isFetching && !query.isPending}
      error={
        query.isError
          ? {
              /**
               * Thử tải lại danh sách sau lỗi.
               *
               * @returns Promise kết quả truy vấn.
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
      bulkActions={
        canUpdate
          ? [
              {
                key: "reclassify",
                label: t("actions.reclassify"),
                icon: ScanSearch,
                onClick: state.reclassify,
              },
              {
                key: "recalculate",
                label: t("actions.recalculate"),
                icon: Calculator,
                onClick: state.recalculate,
              },
            ]
          : undefined
      }
      aria-label={t("title")}
    />
  );
}
