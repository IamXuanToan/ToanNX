"use client";

import { useTranslations } from "next-intl";

import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { TimestampText } from "@/shares/components/common/timestamp-text";

import type { SystemAnnouncement } from "../../types/notification.types";
import { useAnnouncementTable } from "./hooks/use-announcement-table";

const LEVEL_TONE = { INFO: "info", WARNING: "warning", ERROR: "danger" } as const;

/**
 * Hiển thị bảng thông báo chung với các cột và thao tác được cấu hình.
 *
 * @param props - Quyền thu hồi.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Bảng thông báo hệ thống đã gửi.
 */
export function AnnouncementTable({ canDelete }: { canDelete: boolean }) {
  const t = useTranslations("system.notifications.announcements");
  const state = useAnnouncementTable();
  const { table, query } = state;
  const columns: DataTableColumn<SystemAnnouncement>[] = [
    {
      id: "title",
      header: t("fields.title"),
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị ô `title` của bảng thông báo chung.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng thông báo chung đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => <span className="font-medium">{row.title}</span>,
    },
    {
      id: "level",
      header: t("fields.level"),
      /**
       * Hiển thị ô `level` của bảng thông báo chung.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng thông báo chung đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => (
        <StatusBadge tone={LEVEL_TONE[row.level]}>{t(`level.${row.level}`)}</StatusBadge>
      ),
    },
    {
      id: "target",
      header: t("fields.target"),
      /**
       * Hiển thị ô `target` của bảng thông báo chung.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng thông báo chung đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => t(`target.${row.target}`),
    },
    {
      id: "recipients",
      header: t("fields.recipients"),
      align: "end",
      /**
       * Hiển thị ô `recipients` của bảng thông báo chung.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng thông báo chung đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => row.recipientCount,
    },
    {
      id: "sentAt",
      header: t("fields.sentAt"),
      sortKey: "created_at",
      /**
       * Hiển thị phần giao diện thông báo chung và kết nối các tương tác của component.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng thông báo chung đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => <TimestampText value={row.sentAt} />,
    },
  ];
  return (
    <DataTable
      tableId="system-announcements"
      columns={columns}
      rows={query.data?.items}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.title}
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
      aria-label={t("title")}
    />
  );
}
