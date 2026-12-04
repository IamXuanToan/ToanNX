"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Badge } from "@/shares/components/ui/badge";

import { SYSTEM_ROUTES } from "../../constants/routes";
import { JOURNAL_ACTIONS, type JournalEntry } from "../../types/journal-entry.types";
import { useJournalTable } from "./hooks/use-journal-table";

/**
 * Bảng nhật ký toàn hệ thống: thời điểm, người làm, tài nguyên (module.model), bản ghi, hành động, field đổi.
 * Chỉ đọc (không chọn dòng, không thao tác).
 *
 * @param props - Dữ liệu và callback của component, gồm `canDelete`.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Bảng nhật ký.
 */
export function JournalTable({ canDelete }: { canDelete: boolean }) {
  const t = useTranslations("system.journal");
  const state = useJournalTable();
  const { table, query, resources, resourceName, summarize } = state;

  const columns: DataTableColumn<JournalEntry>[] = [
    {
      id: "object",
      header: t("columns.object"),
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị ô `object` của bảng lịch sử thay đổi.
       *
       * @param entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
       * @returns Nội dung ô bảng lịch sử thay đổi đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (entry) => (
        <div className="min-w-0">
          <Link
            href={SYSTEM_ROUTES.journalEntryDetail(entry.id)}
            className="block truncate font-medium hover:underline"
          >
            {entry.objectLabel || entry.objectId}
          </Link>
          <p className="text-muted-foreground truncate text-xs">
            {resourceName.get(entry.resource) ?? entry.resource}
          </p>
        </div>
      ),
    },
    {
      id: "action",
      header: t("columns.action"),
      /**
       * Hiển thị ô `action` của bảng lịch sử thay đổi.
       *
       * @param entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
       * @returns Nội dung ô bảng lịch sử thay đổi đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (entry) => (
        <Badge variant={entry.action === "DELETE" ? "destructive" : "secondary"}>
          {entry.action === "EVENT" ? entry.event : t(`actions.${entry.action}`)}
        </Badge>
      ),
    },
    {
      id: "changes",
      header: t("columns.changes"),
      hideBelow: "lg",
      /**
       * Hiển thị ô `changes` của bảng lịch sử thay đổi.
       *
       * @param entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
       * @returns Nội dung ô bảng lịch sử thay đổi đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (entry) => {
        const { lines, more } = summarize(entry);
        if (!lines.length) return <span className="text-muted-foreground">—</span>;
        return (
          <div className="max-w-md space-y-0.5 text-xs">
            {lines.map((line) => (
              <div key={line.field} className="truncate">
                <span className="text-muted-foreground">{line.label}: </span>
                <span className="text-muted-foreground line-through">{line.before}</span>
                {" → "}
                <span>{line.after}</span>
              </div>
            ))}
            {more ? (
              <div className="text-muted-foreground">{t("moreFields", { count: more })}</div>
            ) : null}
          </div>
        );
      },
    },
    {
      id: "actor",
      header: t("columns.actor"),
      /**
       * Hiển thị ô `actor` của bảng lịch sử thay đổi.
       *
       * @param entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
       * @returns Nội dung ô bảng lịch sử thay đổi đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (entry) =>
        entry.actorDisplayName ||
        entry.actorLabel || <span className="text-muted-foreground">{t("system")}</span>,
    },
    {
      id: "createdAt",
      header: t("columns.createdAt"),
      sortKey: "created_at",
      /**
       * Hiển thị ô `createdAt` của bảng lịch sử thay đổi.
       *
       * @param entry - Bản ghi lịch sử hoặc phần tử dữ liệu đang xét.
       * @returns Nội dung ô bảng lịch sử thay đổi đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (entry) => (
        <span className="text-muted-foreground">
          <TimestampText value={entry.createdAt} />
        </span>
      ),
    },
  ];

  return (
    <DataTable
      tableId="journal-entries"
      columns={columns}
      rows={query.data?.items}
      getRowId={(entry) => entry.id}
      getRowLabel={(entry) => entry.objectLabel}
      onView={state.view}
      onDelete={state.remove}
      can={{ delete: canDelete }}
      onBulkDelete={canDelete ? state.bulkDelete : undefined}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          <FilterSelect
            label={t("columns.resource")}
            value={table.getFilterValues("resource")}
            onValueChange={(values) => table.setFilterValues("resource", values)}
            options={(resources.data ?? []).map((item) => ({
              value: item.resource,
              label: `${item.name} (${item.resource})`,
            }))}
          />
          <FilterSelect
            label={t("columns.action")}
            value={table.getFilterValues("action")}
            onValueChange={(values) => table.setFilterValues("action", values)}
            options={JOURNAL_ACTIONS.map((value) => ({ value, label: t(`actions.${value}`) }))}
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
      aria-label={t("title")}
    />
  );
}
