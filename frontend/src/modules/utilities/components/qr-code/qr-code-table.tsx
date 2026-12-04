"use client";

import type { ComponentProps } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Badge } from "@/shares/components/ui/badge";
import { formatUserDisplayName, formatUserDisplayTooltip } from "@/shares/lib/user-display";

import { UTILITIES_ROUTES } from "../../constants/routes";
import { QR_TYPES, type QrCode } from "../../types/qr-code.types";
import { useQrCodeTable } from "./hooks/use-qr-code-table";

/**
 * Hợp đồng hàm dựng đường dẫn chi tiết từ định danh bản ghi.
 */
type DetailRouteFn = (id: string) => { pathname: string; params: Record<string, string> };

/**
 * Bảng mã QR: ảnh nhỏ + tên, loại, chủ sở hữu (khi xem được của mọi người), cập nhật; Sửa, Xóa, xóa hàng loạt.
 * Hỗ trợ truyền detailRoute và ownerId cho Client Portal.
 *
 * @param props - Quyền sửa/xóa, cờ hiện chủ sở hữu và các tùy biến điều hướng.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.showOwner - Cờ hiển thị thông tin chủ sở hữu trên bảng hoặc bộ lọc.
 * @param props.ownerOnly - Cờ yêu cầu giao diện hoặc truy vấn chỉ dùng dữ liệu của chủ sở hữu hiện tại.
 * @param props.ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
 * @param props.detailRoute - Hàm dựng đường dẫn xem chi tiết từ ID bản ghi.
 * @returns Bảng.
 */
export function QrCodeTable({
  canUpdate,
  canDelete,
  showOwner,
  ownerOnly,
  ownerId,
  detailRoute,
}: {
  canUpdate: boolean;
  canDelete: boolean;
  showOwner: boolean;
  ownerOnly?: boolean;
  ownerId?: string;
  detailRoute?: DetailRouteFn;
}) {
  const t = useTranslations("utilities.qrCodes");
  const state = useQrCodeTable({ ownerOnly, ownerId, detailRoute });
  const { table, query } = state;

  /**
   * Dựng đường dẫn đích tương ứng bản ghi và ngữ cảnh điều hướng hiện tại.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Href chi tiết mã QR do detailRoute cung cấp hoặc route mã QR mặc định.
   */
  const getTargetHref = (id: string): ComponentProps<typeof Link>["href"] =>
    (detailRoute ? detailRoute(id) : UTILITIES_ROUTES.qrCodeDetail(id)) as ComponentProps<
      typeof Link
    >["href"];

  const columns: DataTableColumn<QrCode>[] = [
    {
      id: "name",
      header: t("columns.name"),
      sortKey: "name",
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị ô `name` của bảng mã QR.
       *
       * @param code - Mã định danh cần tra cứu hoặc đối chiếu.
       * @returns Nội dung ô bảng mã QR đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (code) => (
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border bg-white">
            <Image
              src={code.image.url}
              alt={code.name}
              fill
              sizes="40px"
              unoptimized
              className="object-contain p-0.5"
            />
          </div>
          <Link
            href={getTargetHref(code.id)}
            className="hover:text-primary truncate font-medium underline-offset-4 hover:underline"
          >
            {code.name}
          </Link>
        </div>
      ),
    },
    {
      id: "qrType",
      header: t("columns.qrType"),
      sortKey: "qr_type",
      /**
       * Hiển thị phần giao diện mã QR và kết nối các tương tác của component.
       *
       * @param code - Mã định danh cần tra cứu hoặc đối chiếu.
       * @returns Nội dung ô bảng mã QR đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (code) => <Badge variant="secondary">{t(`types.${code.qrType}`)}</Badge>,
    },
    ...(showOwner
      ? [
          {
            id: "owner",
            header: t("columns.owner"),
            hideBelow: "lg" as const,
            /**
             * Hiển thị ô `owner` của bảng mã QR.
             *
             * @param code - Mã định danh cần tra cứu hoặc đối chiếu.
             * @returns Nội dung ô bảng mã QR đã áp dụng định dạng và quyền thao tác khi có.
             */
            cell: (code: QrCode) => {
              const ownerLabel = formatUserDisplayName(code.owner);
              return (
                <AppTooltip content={formatUserDisplayTooltip(code.owner)}>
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
      id: "updatedAt",
      header: t("columns.updatedAt"),
      sortKey: "updated_at",
      /**
       * Hiển thị ô `updatedAt` của bảng mã QR.
       *
       * @param code - Mã định danh cần tra cứu hoặc đối chiếu.
       * @returns Nội dung ô bảng mã QR đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (code) => (
        <span className="text-muted-foreground">
          <TimestampText value={code.updatedAt} />
        </span>
      ),
    },
  ];

  return (
    <DataTable
      tableId="qr-codes"
      columns={columns}
      rows={query.data?.items}
      getRowId={(code) => code.id}
      getRowLabel={(code) => code.name}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <FilterSelect
          label={t("columns.qrType")}
          value={table.getFilterValues("qrType")}
          onValueChange={(values) => table.setFilterValues("qrType", values)}
          options={QR_TYPES.map((type) => ({
            value: type,
            label: t(`types.${type}`),
          }))}
        />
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
