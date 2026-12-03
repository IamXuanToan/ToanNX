"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { TimestampText } from "@/shares/components/common/timestamp-text";

import type { NotificationDelivery } from "../../types/notification.types";
import { useNotificationDeliveryTable } from "./hooks/use-notification-delivery-table";

const STATUS_TONE = {
  PENDING: "info",
  SENT: "success",
  FAILED: "danger",
  SKIPPED: "neutral",
} as const;
const STATUSES = ["PENDING", "SENT", "FAILED", "SKIPPED"] as const;
const CHANNELS = ["PUSH", "EMAIL", "TELEGRAM"] as const;

/**
 * Hiển thị bảng nhật ký gửi thông báo với các cột và thao tác được cấu hình.
 *
 * @param props - Quyền gửi lại.
 * @param props.canRetry - Cờ quyền `canRetry` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Bảng nhật ký gửi thông báo.
 */
export function NotificationDeliveryTable({
  canRetry,
  canDelete,
}: {
  canRetry: boolean;
  canDelete: boolean;
}) {
  const t = useTranslations("system.notifications.deliveries");
  const state = useNotificationDeliveryTable();
  const { table, query } = state;
  const columns: DataTableColumn<NotificationDelivery>[] = [
    {
      id: "createdAt",
      header: t("columns.createdAt"),
      sortKey: "created_at",
      mobile: "title",
      /**
       * Hiển thị phần giao diện nhật ký gửi thông báo và kết nối các tương tác của component.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng nhật ký gửi thông báo đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => <TimestampText value={row.createdAt} />,
    },
    {
      id: "title",
      header: t("columns.title"),
      className: "md:w-full",
      /**
       * Hiển thị ô `title` của bảng nhật ký gửi thông báo.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng nhật ký gửi thông báo đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => <span className="block max-w-96 truncate">{row.title}</span>,
    },
    {
      id: "recipient",
      header: t("columns.recipient"),
      hideBelow: "lg",
      /**
       * Hiển thị ô `recipient` của bảng nhật ký gửi thông báo.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng nhật ký gửi thông báo đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => row.recipientName,
    },
    {
      id: "channel",
      header: t("columns.channel"),
      /**
       * Hiển thị ô `channel` của bảng nhật ký gửi thông báo.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng nhật ký gửi thông báo đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => t(`channel.${row.channel}`),
    },
    {
      id: "status",
      header: t("columns.status"),
      /**
       * Hiển thị ô `status` của bảng nhật ký gửi thông báo.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng nhật ký gửi thông báo đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => (
        <span className="flex flex-col gap-0.5">
          <StatusBadge tone={STATUS_TONE[row.status]}>{t(`status.${row.status}`)}</StatusBadge>
          {row.lastErrorCode ? (
            <span className="text-muted-foreground text-xs">{row.lastErrorCode}</span>
          ) : null}
        </span>
      ),
    },
    {
      id: "attempts",
      header: t("columns.attempts"),
      align: "end",
      /**
       * Hiển thị ô `attempts` của bảng nhật ký gửi thông báo.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng nhật ký gửi thông báo đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => row.attempts,
    },
  ];
  return (
    <DataTable
      tableId="notification-deliveries"
      columns={columns}
      rows={query.data?.items}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.title}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          <FilterSelect
            label={t("columns.status")}
            value={table.getFilterValues("status")}
            onValueChange={(values) => table.setFilterValues("status", values)}
            options={STATUSES.map((status) => ({ value: status, label: t(`status.${status}`) }))}
          />
          <FilterSelect
            label={t("columns.channel")}
            value={table.getFilterValues("channel")}
            onValueChange={(values) => table.setFilterValues("channel", values)}
            options={CHANNELS.map((channel) => ({
              value: channel,
              label: t(`channel.${channel}`),
            }))}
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
      rowActions={
        canRetry
          ? [
              {
                key: "retry",
                label: t("retry"),
                icon: RotateCcw,
                onClick: state.retry,
                /**
                 * Quyết định thao tác có được hiển thị cho bản ghi và quyền hiện tại.
                 *
                 * @param row - Dòng dữ liệu hiện tại của bảng.
                 * @returns `true` khi lượt gửi có trạng thái SENT hoặc PENDING và cần ẩn thao tác tương ứng.
                 */
                hidden: (row) => row.status === "SENT" || row.status === "PENDING",
              },
            ]
          : undefined
      }
      aria-label={t("title")}
    />
  );
}
