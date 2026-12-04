"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { StatusBadge, type StatusTone } from "@/shares/components/common/status-badge";
import { DEFAULT_CURRENCY } from "@/shares/constants/currency";
import { formatExplicitDate } from "@/shares/lib/date-time-format";
import { formatDisplayMoney } from "@/shares/lib/number-format";
import { formatOwnerDisplayName, formatOwnerDisplayTooltip } from "@/shares/lib/user-display";

import { CLAIM_STATUSES, CLAIM_TYPES } from "../../constants/defaults";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import type {
  AssetWarrantyClaim,
  WarrantyClaimStatus,
} from "../../types/asset-warranty-claim.types";
import { useWarrantyClaimTable } from "./hooks/use-warranty-claim-table";

const STATUS_TONE: Record<WarrantyClaimStatus, StatusTone> = {
  SUBMITTED: "info",
  INSPECTING: "info",
  WAITING_PARTS: "warning",
  COMPLETED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
};

/**
 * Hiển thị bảng yêu cầu bảo hành với các cột và thao tác được cấu hình.
 *
 * @param props - Quyền sửa/xóa và `assetId` tùy chọn khi nhúng trong chi tiết thiết bị.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.assetId - Giá trị thiết bị của phần giao diện hiện tại.
 * @returns Bảng
 * Phiếu bảo hành / sửa chữa thiết bị.
 */
export function WarrantyClaimTable({
  canUpdate,
  canDelete,
  assetId,
}: {
  canUpdate: boolean;
  canDelete: boolean;
  assetId?: string;
}) {
  const t = useTranslations("workspace.warrantyClaims");
  const tCommon = useTranslations("workspace.common");
  const state = useWarrantyClaimTable(assetId);
  const { table, query } = state;

  const columns: DataTableColumn<AssetWarrantyClaim>[] = [
    {
      id: "claimCode",
      header: t("fields.claimCode"),
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị ô `claimCode` của bảng yêu cầu bảo hành.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng yêu cầu bảo hành đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <div className="min-w-0">
          <Link
            href={WORKSPACE_ROUTES.warrantyClaimDetail(item.id)}
            className="hover:text-primary font-medium underline-offset-4 hover:underline"
          >
            {item.claimCode || item.issueDescription}
          </Link>
          {assetId ? (
            item.claimCode && item.issueDescription ? (
              <p className="text-muted-foreground max-w-md truncate text-xs">
                {item.issueDescription}
              </p>
            ) : null
          ) : (
            <p className="text-muted-foreground truncate text-xs">
              <Link href={WORKSPACE_ROUTES.assetDetail(item.assetId)} className="hover:underline">
                {item.assetName}
              </Link>
            </p>
          )}
        </div>
      ),
    },
    {
      id: "claimType",
      header: t("fields.claimType"),
      /**
       * Hiển thị ô `claimType` của bảng yêu cầu bảo hành.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng yêu cầu bảo hành đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => t(`types.${item.claimType}`),
    },
    {
      id: "status",
      header: t("fields.status"),
      /**
       * Hiển thị ô `status` của bảng yêu cầu bảo hành.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng yêu cầu bảo hành đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <StatusBadge tone={STATUS_TONE[item.status]}>{t(`statuses.${item.status}`)}</StatusBadge>
      ),
    },
    {
      id: "submittedDate",
      header: t("fields.submittedDate"),
      sortKey: "submitted_date",
      /**
       * Hiển thị ô `submittedDate` của bảng yêu cầu bảo hành.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng yêu cầu bảo hành đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <span className="whitespace-nowrap tabular-nums">
          {formatExplicitDate(item.submittedDate)}
        </span>
      ),
    },
    {
      id: "costVnd",
      header: t("fields.costVnd"),
      sortKey: "cost_vnd",
      align: "end",
      /**
       * Hiển thị ô `costVnd` của bảng yêu cầu bảo hành.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng yêu cầu bảo hành đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <span className="tabular-nums">
          {formatDisplayMoney(item.costVnd, { currency: DEFAULT_CURRENCY })}
        </span>
      ),
    },
    {
      id: "serviceCenter",
      header: t("fields.serviceCenter"),
      hideBelow: "lg",
      /**
       * Hiển thị ô `serviceCenter` của bảng yêu cầu bảo hành.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng yêu cầu bảo hành đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => item.serviceCenter || "—",
    },
    ...(state.canManageAll && !assetId
      ? [
          {
            id: "owner",
            header: tCommon("owner"),
            hideBelow: "xl" as const,
            /**
             * Hiển thị ô `owner` của bảng yêu cầu bảo hành.
             *
             * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
             * @returns Nội dung ô bảng yêu cầu bảo hành đã áp dụng định dạng và quyền thao tác khi có.
             */
            cell: (item: AssetWarrantyClaim) => {
              const ownerLabel = formatOwnerDisplayName(item);
              return (
                <AppTooltip content={formatOwnerDisplayTooltip(item)}>
                  <span className="text-muted-foreground block max-w-44 truncate">
                    {ownerLabel || "—"}
                  </span>
                </AppTooltip>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <DataTable
      tableId={assetId ? "workspace-asset-claims" : "workspace-warranty-claims"}
      columns={columns}
      rows={query.data?.items}
      getRowId={(item) => item.id}
      getRowLabel={(item) => item.claimCode || item.assetName}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          {assetId ? null : (
            <FilterSelect
              label={t("fields.assetId")}
              value={table.getFilterValues("asset")}
              onValueChange={(values) => table.setFilterValues("asset", values.slice(-1))}
              options={state.assetOptions}
            />
          )}
          <FilterSelect
            label={t("fields.claimType")}
            value={table.getFilterValues("claimType")}
            onValueChange={(values) => table.setFilterValues("claimType", values)}
            options={CLAIM_TYPES.map((type) => ({ value: type, label: t(`types.${type}`) }))}
          />
          <FilterSelect
            label={t("fields.status")}
            value={table.getFilterValues("status")}
            onValueChange={(values) => table.setFilterValues("status", values)}
            options={CLAIM_STATUSES.map((s) => ({ value: s, label: t(`statuses.${s}`) }))}
          />
          <FilterSelect
            label={t("fields.isCoveredByWarranty")}
            value={table.getFilterValues("isCoveredByWarranty")}
            onValueChange={(values) =>
              table.setFilterValues("isCoveredByWarranty", values.slice(-1))
            }
            options={[
              { value: "true", label: t("coveredYes") },
              { value: "false", label: t("coveredNo") },
            ]}
          />
          {state.canFilterOwner && !assetId ? (
            <FilterSelect
              label={tCommon("owner")}
              value={table.getFilterValues("owner")}
              onValueChange={(values) => table.setFilterValues("owner", values.slice(-1))}
              options={state.ownerOptions}
            />
          ) : null}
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
      empty={{ title: tCommon("noData") }}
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
