"use client";

import { useTranslations } from "next-intl";

import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Badge } from "@/shares/components/ui/badge";
import { SelectField } from "@/shares/components/common/select-field";

import type { SystemSetting } from "../../types/setting.types";
import { useSettingTable } from "./hooks/use-setting-table";
import { SettingEditDialog } from "./setting-edit-dialog";

/**
 * Hợp đồng dữ liệu và callback cấu hình cho cấu hình hệ thống.
 */
interface SettingTableProps {
  canUpdate: boolean;
}

/**
 * Bảng hiển thị danh sách cấu hình hệ thống:
 * Tìm kiếm/lọc theo nhóm, hiển thị key-value; cấu hình nội bộ chỉ được xem và sửa, không xóa.
 *
 * @param props - Quyền sửa cấu hình.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Bảng cấu hình hệ thống.
 */
export function SettingTable({ canUpdate }: SettingTableProps) {
  const t = useTranslations("system.settings.table");
  const state = useSettingTable();
  const { query, table, selectedSetting, isEditDialogOpen, isReadOnly, closeEditDialog } = state;

  const columns: DataTableColumn<SystemSetting>[] = [
    {
      id: "key",
      header: t("columns.key"),
      sortKey: "key",
      mobile: "title",
      className: "md:w-1/3",
      /**
       * Hiển thị ô `key` của bảng cấu hình hệ thống.
       *
       * @param setting - Bản ghi cấu hình đang được xử lý.
       * @returns Nội dung ô bảng cấu hình hệ thống đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (setting) => (
        <div className="space-y-1">
          <p className="text-foreground text-sm font-medium whitespace-normal">
            {setting.description || setting.key}
          </p>
          <p className="text-muted-foreground font-mono text-xs break-all">{setting.key}</p>
        </div>
      ),
    },
    {
      id: "value",
      header: t("columns.value"),
      className: "max-w-xs",
      /**
       * Hiển thị ô `value` của bảng cấu hình hệ thống.
       *
       * @param setting - Bản ghi cấu hình đang được xử lý.
       * @returns Nội dung ô bảng cấu hình hệ thống đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (setting) => {
        const val = setting.value;
        if (typeof val === "boolean") {
          return (
            <Badge
              variant="outline"
              className={
                val
                  ? "border-emerald-500/30 bg-emerald-500/10 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
                  : "border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-700 dark:text-amber-400"
              }
            >
              {val ? t("enabled") : t("disabled")}
            </Badge>
          );
        }
        return (
          <code className="bg-muted text-muted-foreground block max-w-xs truncate rounded px-1.5 py-0.5 font-mono text-xs">
            {JSON.stringify(val)}
          </code>
        );
      },
    },
    {
      id: "category",
      header: t("columns.category"),
      sortKey: "category",
      mobile: "hidden",
      /**
       * Hiển thị ô `category` của bảng cấu hình hệ thống.
       *
       * @param setting - Bản ghi cấu hình đang được xử lý.
       * @returns Nội dung ô bảng cấu hình hệ thống đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (setting) => (
        <Badge variant="outline" className="text-xs">
          {t.has(`categories.${setting.category}` as never)
            ? t(`categories.${setting.category}` as never)
            : setting.category}
        </Badge>
      ),
    },
    {
      id: "isPublic",
      header: t("columns.isPublic"),
      /**
       * Hiển thị ô `isPublic` của bảng cấu hình hệ thống.
       *
       * @param setting - Bản ghi cấu hình đang được xử lý.
       * @returns Nội dung ô bảng cấu hình hệ thống đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (setting) => (
        <Badge
          variant="outline"
          className={
            setting.isPublic
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-border/60 text-muted-foreground"
          }
        >
          {setting.isPublic ? t("publicBadge") : t("privateBadge")}
        </Badge>
      ),
    },
    {
      id: "updatedAt",
      header: t("columns.updatedAt"),
      sortKey: "updated_at",
      mobile: "hidden",
      /**
       * Hiển thị ô `updatedAt` của bảng cấu hình hệ thống.
       *
       * @param setting - Bản ghi cấu hình đang được xử lý.
       * @returns Nội dung ô bảng cấu hình hệ thống đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (setting) => (
        <span className="text-muted-foreground text-xs">
          <TimestampText value={setting.updatedAt} />
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 w-full sm:max-w-xs">
        <SelectField
          aria-label={t("categoryFilter")}
          value={table.extraFilters.category ?? "all"}
          onValueChange={(value) =>
            table.setFilter("category", value === "all" ? undefined : value)
          }
          options={[
            { value: "all", label: t("allCategories") },
            ...state.categories.map((value) => ({
              value,
              label: t.has(`categories.${value}` as never)
                ? t(`categories.${value}` as never)
                : value,
            })),
          ]}
        />
      </div>
      <DataTable
        tableId="system-settings-table"
        columns={columns}
        rows={query.data?.items}
        getRowId={(setting) => setting.id}
        getRowLabel={(setting) => setting.key}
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
                 * @returns Promise kết quả React Query của lần tải lại danh sách cấu hình.
                 */
                onRetry: () => query.refetch(),
              }
            : null
        }
        empty={{ title: t("empty") }}
        onReload={() => query.refetch()}
        onView={state.view}
        onEdit={state.edit}
        can={{ update: canUpdate }}
        pagination={
          query.data
            ? {
                value: query.data.pagination,
                onPageChange: table.onPageChange,
                onPageSizeChange: table.onPageSizeChange,
              }
            : undefined
        }
      />

      <SettingEditDialog
        setting={selectedSetting}
        open={isEditDialogOpen}
        readOnly={isReadOnly || !canUpdate}
        onOpenChange={(open) => {
          if (!open) closeEditDialog();
        }}
      />
    </>
  );
}
