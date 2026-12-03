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

import {
  ASSET_CATEGORIES,
  ASSET_PURCHASE_CHANNELS,
  ASSET_STATUSES,
  ASSET_WARRANTY_TYPES,
} from "../../constants/defaults";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import type { Asset, AssetStatus } from "../../types/asset.types";
import { useAssetTable } from "./hooks/use-asset-table";

const STATUS_TONE: Record<AssetStatus, StatusTone> = {
  IN_USE: "success",
  BACKUP: "neutral",
  IN_WARRANTY: "info",
  IN_REPAIR: "warning",
  SOLD: "neutral",
  BROKEN: "danger",
};

/**
 * Hiển thị bảng thiết bị với các cột và thao tác được cấu hình.
 *
 * @param props - Quyền sửa/xóa.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Bảng Thiết bị & Tài sản cá nhân.
 */
export function AssetTable({ canUpdate, canDelete }: { canUpdate: boolean; canDelete: boolean }) {
  const t = useTranslations("workspace.assets");
  const tCommon = useTranslations("workspace.common");
  const state = useAssetTable();
  const { table, query } = state;

  const columns: DataTableColumn<Asset>[] = [
    {
      id: "name",
      header: t("fields.name"),
      sortKey: "name",
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị ô `name` của bảng thiết bị.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng thiết bị đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <div className="min-w-0">
          <Link
            href={WORKSPACE_ROUTES.assetDetail(item.id)}
            className="hover:text-primary font-medium underline-offset-4 hover:underline"
          >
            {item.name}
          </Link>
          {item.brand || item.modelCode ? (
            <p className="text-muted-foreground truncate text-xs">
              {[item.brandRef?.name || item.brand, item.modelCode].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "category",
      header: t("fields.category"),
      /**
       * Hiển thị ô `category` của bảng thiết bị.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng thiết bị đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => item.categoryRef?.name || t(`categories.${item.category}`),
    },
    {
      id: "status",
      header: t("fields.status"),
      /**
       * Hiển thị ô `status` của bảng thiết bị.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng thiết bị đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <StatusBadge tone={STATUS_TONE[item.status]}>
          {item.statusRef?.name || t(`statuses.${item.status}`)}
        </StatusBadge>
      ),
    },
    {
      id: "purchasePriceVnd",
      header: t("fields.purchasePriceVnd"),
      sortKey: "purchase_price_vnd",
      align: "end",
      /**
       * Hiển thị ô `purchasePriceVnd` của bảng thiết bị.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng thiết bị đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <span className="tabular-nums">
          {formatDisplayMoney(item.purchasePriceVnd, { currency: DEFAULT_CURRENCY })}
        </span>
      ),
    },
    {
      id: "warrantyEndDate",
      header: t("fields.warrantyEndDate"),
      sortKey: "warranty_end_date",
      hideBelow: "lg",
      /**
       * Hiển thị ô `warrantyEndDate` của bảng thiết bị.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng thiết bị đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) =>
        item.warrantyEndDate ? (
          <span className="whitespace-nowrap tabular-nums">
            {formatExplicitDate(item.warrantyEndDate)}
          </span>
        ) : (
          "—"
        ),
    },
    {
      id: "claims",
      header: t("fields.warrantyClaimCount"),
      align: "end",
      hideBelow: "lg",
      /**
       * Hiển thị ô `claims` của bảng thiết bị.
       *
       * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
       * @returns Nội dung ô bảng thiết bị đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (item) => (
        <Link
          href={
            {
              ...WORKSPACE_ROUTES.assetDetail(item.id),
              query: { tab: "claims" },
            } as never
          }
          className="text-primary font-medium tabular-nums underline-offset-4 hover:underline"
        >
          {item.totalClaimCount} ({item.openClaimCount})
        </Link>
      ),
    },
    ...(state.canManageAll
      ? [
          {
            id: "owner",
            header: tCommon("owner"),
            hideBelow: "xl" as const,
            /**
             * Hiển thị ô `owner` của bảng thiết bị.
             *
             * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
             * @returns Nội dung ô bảng thiết bị đã áp dụng định dạng và quyền thao tác khi có.
             */
            cell: (item: Asset) => {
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
      tableId="workspace-assets"
      columns={columns}
      rows={query.data?.items}
      getRowId={(item) => item.id}
      getRowLabel={(item) => item.name}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          <FilterSelect
            label={t("fields.brand")}
            value={table.getFilterValues("brandRef")}
            onValueChange={(values) => table.setFilterValues("brandRef", values)}
            options={state.lookupOptions("ASSET_BRAND")}
          />
          <FilterSelect
            label={t("fields.category")}
            value={table.getFilterValues("category")}
            onValueChange={(values) => table.setFilterValues("category", values)}
            options={[
              ...ASSET_CATEGORIES.map((c) => ({ value: c, label: t(`categories.${c}`) })),
              ...state.lookupOptions("ASSET_CATEGORY"),
            ]}
          />
          <FilterSelect
            label={t("fields.status")}
            value={table.getFilterValues("status")}
            onValueChange={(values) => table.setFilterValues("status", values)}
            options={[
              ...ASSET_STATUSES.map((s) => ({ value: s, label: t(`statuses.${s}`) })),
              ...state.lookupOptions("ASSET_STATUS"),
            ]}
          />
          <FilterSelect
            label={t("fields.warrantyType")}
            value={table.getFilterValues("warrantyType")}
            onValueChange={(values) => table.setFilterValues("warrantyType", values)}
            options={[
              ...ASSET_WARRANTY_TYPES.map((w) => ({
                value: w,
                label: t(`warrantyTypes.${w}`),
              })),
              ...state.lookupOptions("ASSET_WARRANTY_TYPE"),
            ]}
          />
          <FilterSelect
            label={t("fields.purchaseChannel")}
            value={table.getFilterValues("purchaseChannel")}
            onValueChange={(values) => table.setFilterValues("purchaseChannel", values)}
            options={[
              ...ASSET_PURCHASE_CHANNELS.map((ch) => ({
                value: ch,
                label: t(`channels.${ch}`),
              })),
              ...state.lookupOptions("ASSET_PURCHASE_CHANNEL"),
            ]}
          />
          {state.canFilterOwner ? (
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
