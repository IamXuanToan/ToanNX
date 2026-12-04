/**
 * Bảng quản trị danh sách chương truyện (`ChapterTable`).
 */

"use client";

import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";

import { createBooleanBulkStatus } from "@/shares/lib/bulk-status";
import { formatDisplayNumber, getNumberLocale } from "@/shares/lib/number-format";
import { NOVEL_ROUTES } from "../../constants/routes";
import type { ChapterListItem } from "../../types/chapter.types";
import { useChapterTable } from "./hooks/use-chapter-table";

/**
 * Bảng danh sách chương truyện.
 *
 * @param props - novelId để lọc, quyền sửa, quyền xóa.
 * @param props.novelId - Khóa chính truyện liên quan tới danh sách chương hoặc lịch sử.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @returns DataTable chương.
 */
export function ChapterTable({
  novelId,
  canUpdate = false,
  canDelete = false,
}: {
  novelId?: string;
  canUpdate?: boolean;
  canDelete?: boolean;
}) {
  const t = useTranslations("novel.chapters");
  const tPublish = useTranslations("novel.novelForm.fields");
  const numberLocale = getNumberLocale(useLocale());
  const state = useChapterTable({ novelId });
  const { table, query } = state;

  const columns: DataTableColumn<ChapterListItem>[] = [
    {
      id: "chapterNumber",
      header: "#",
      sortKey: "chapter_number",
      /**
       * Hiển thị ô `chapterNumber` của bảng chương truyện.
       *
       * @param chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
       * @returns Nội dung ô bảng chương truyện đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (chapter) => <span className="font-mono font-medium">#{chapter.chapterNumber}</span>,
    },
    {
      id: "title",
      header: t("fields.title"),
      sortKey: "title",
      mobile: "title",
      className: "md:w-1/2",
      /**
       * Hiển thị ô `title` của bảng chương truyện.
       *
       * @param chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
       * @returns Nội dung ô bảng chương truyện đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (chapter) => (
        <div>
          {canUpdate ? (
            <Link
              href={NOVEL_ROUTES.adminChapterDetail(chapter.id)}
              className="block truncate font-medium hover:underline"
            >
              {chapter.title}
            </Link>
          ) : (
            <span className="block truncate font-medium">{chapter.title}</span>
          )}
          <span className="text-muted-foreground block truncate font-mono text-xs">
            /{chapter.slug}
          </span>
        </div>
      ),
    },
    {
      id: "wordCount",
      header: t("fields.wordCount"),
      /**
       * Hiển thị ô `wordCount` của bảng chương truyện.
       *
       * @param chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
       * @returns Nội dung ô bảng chương truyện đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (chapter) => (
        <span className="text-muted-foreground font-mono text-xs">
          {formatDisplayNumber(chapter.wordCount ?? 0, { locale: numberLocale })}
        </span>
      ),
    },
    {
      id: "viewsCount",
      header: t("fields.viewsCount"),
      /**
       * Hiển thị ô `viewsCount` của bảng chương truyện.
       *
       * @param chapter - Chương truyện được chọn để hiển thị hoặc thao tác.
       * @returns Nội dung ô bảng chương truyện đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (chapter) => (
        <span className="text-muted-foreground font-mono text-xs">
          {formatDisplayNumber(chapter.viewsCount ?? 0, { locale: numberLocale })}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      tableId="novel-chapters"
      columns={columns}
      rows={query.data?.items}
      getRowId={(chapter) => chapter.id}
      getRowLabel={(chapter) => chapter.title}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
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
               * @returns Promise kết quả React Query của lần tải lại danh sách chương.
               */
              onRetry: () => query.refetch(),
            }
          : null
      }
      empty={{ title: t("noChapters") }}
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
      bulkStatus={
        canUpdate
          ? createBooleanBulkStatus(
              { on: tPublish("published"), off: tPublish("draft") },
              state.bulkSetPublished,
            )
          : undefined
      }
      onBulkDelete={canDelete ? state.bulkDelete : undefined}
      aria-label={t("title")}
    />
  );
}
