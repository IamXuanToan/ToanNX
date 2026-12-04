"use client";

import { Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { Button } from "@/shares/components/ui/button";
import { createBooleanBulkStatus } from "@/shares/lib/bulk-status";

import { isValidHexColor } from "../../constants/chart-colors";
import { useFinanceRoutes } from "../../hooks/use-finance-routes";
import type { Platform } from "../../types/platform.types";
import { usePlatformTable } from "./hooks/use-platform-table";
import { PlatformRulesDialog } from "./platform-rules-dialog";

/**
 * Bảng nền tảng: tên, mã, tiền tệ mặc định, khấu trừ hiện tại, phím tắt quy tắc `+`, trạng thái.
 *
 * @param props - Quyền tạo/sửa/xóa nền tảng và quy tắc phân loại.
 * @param props.canCreate - Cờ quyền `canCreate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canReadRules - Cờ quyền `canReadRules` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canCreateRule - Cờ quyền `canCreateRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canUpdateRule - Cờ quyền `canUpdateRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canDeleteRule - Cờ quyền `canDeleteRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @returns Bảng nền tảng với popup quy tắc gắn đúng nền tảng của từng dòng.
 */
export function PlatformTable({
  canCreate,
  canUpdate,
  canDelete,
  canReadRules = false,
  canCreateRule = false,
  canUpdateRule = false,
  canDeleteRule = false,
}: {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canReadRules?: boolean;
  canCreateRule?: boolean;
  canUpdateRule?: boolean;
  canDeleteRule?: boolean;
}) {
  const t = useTranslations("finance.platforms");
  const tStatus = useTranslations("common.status");
  const routes = useFinanceRoutes();
  const state = usePlatformTable();
  const { table, query } = state;

  const columns: DataTableColumn<Platform>[] = [
    {
      id: "name",
      header: t("fields.name"),
      sortKey: "name",
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị tên và dấu màu nhận diện, mở chi tiết nền tảng theo ngữ cảnh hiện tại.
       *
       * @param platform - Bản ghi nền tảng của dòng.
       * @returns Liên kết chi tiết kèm màu nhận diện nếu hợp lệ.
       */
      cell: (platform) => (
        <Link
          href={routes.platformDetail(platform.id)}
          className="hover:text-primary inline-flex items-center gap-2 font-medium underline-offset-4 hover:underline"
        >
          <span
            aria-hidden
            className="border-border/70 bg-muted inline-block size-3 shrink-0 rounded-full border"
            style={
              isValidHexColor(platform.color) ? { backgroundColor: platform.color } : undefined
            }
          />
          <span>{platform.name}</span>
        </Link>
      ),
    },
    {
      id: "code",
      header: t("fields.code"),
      /**
       * Hiển thị mã kỹ thuật để phân biệt các nền tảng cùng tên.
       *
       * @param platform - Bản ghi nền tảng của dòng.
       * @returns Mã nền tảng trong kiểu chữ code.
       */
      cell: (platform) => <code className="text-xs">{platform.code}</code>,
    },
    {
      id: "currency",
      header: t("fields.defaultCurrency"),
      /**
       * Hiển thị mã tiền tệ mặc định của nền tảng.
       *
       * @param platform - Bản ghi nền tảng của dòng.
       * @returns Mã tiền tệ do API trả về.
       */
      cell: (platform) => platform.defaultCurrencyCode,
    },
    {
      id: "tax",
      header: t("fields.currentTax"),
      /**
       * Phân biệt chưa cấu hình, có khấu trừ và không khấu trừ theo mốc thuế hiện tại.
       *
       * @param platform - Nền tảng và mốc thuế có hiệu lực nếu đã khai báo.
       * @returns Nhãn trạng thái khấu trừ đã dịch.
       */
      cell: (platform) =>
        platform.currentTax ? (
          <StatusBadge tone={platform.currentTax.taxWithheld ? "success" : "neutral"}>
            {platform.currentTax.taxWithheld
              ? t("withheld", { rate: Number(platform.currentTax.rate) })
              : t("notWithheld")}
          </StatusBadge>
        ) : (
          <StatusBadge tone="warning">{t("noRate")}</StatusBadge>
        ),
    },
    ...(canReadRules
      ? [
          {
            id: "rules",
            header: t("manageRules"),
            /**
             * Gắn điểm mở popup vào đúng dòng, tránh trigger rời không có platformId.
             *
             * @param platform - Nền tảng đích của popup quản lý quy tắc.
             * @returns Trigger và popup quy tắc theo quyền, trả focus về dòng này khi đóng.
             */
            cell: (platform: Platform) => (
              <PlatformRulesDialog
                open={state.rulesPlatform?.id === platform.id}
                onOpenChange={(next) => state.setRulesPlatform(next ? platform : null)}
                platformId={platform.id}
                platformName={platform.name}
                canCreate={canCreateRule}
                canUpdate={canUpdateRule}
                canDelete={canDeleteRule}
                triggerTestId={`platform-row-rules-${platform.id}`}
              />
            ),
          },
        ]
      : []),
    {
      id: "status",
      header: t("fields.isActive"),
      /**
       * Hiển thị nền tảng đang dùng hoặc đã tắt.
       *
       * @param platform - Bản ghi nền tảng của dòng.
       * @returns Nhãn trạng thái hoạt động đã dịch.
       */
      cell: (platform) => (
        <StatusBadge tone={platform.isActive ? "success" : "neutral"}>
          {platform.isActive ? tStatus("active") : tStatus("inactive")}
        </StatusBadge>
      ),
    },
  ];

  return (
    <>
      <DataTable
        tableId="finance-platforms"
        columns={columns}
        rows={query.data?.items}
        getRowId={(platform) => platform.id}
        getRowLabel={(platform) => platform.name}
        search={{ ...table.search, placeholder: t("searchPlaceholder") }}
        onClearFilters={table.hasFilters ? table.clearFilters : undefined}
        filters={
          <FilterSelect
            label={t("fields.isActive")}
            value={table.getFilterValues("isActive")}
            onValueChange={(values) => table.setFilterValues("isActive", values)}
            options={[
              { value: "true", label: tStatus("active") },
              { value: "false", label: tStatus("inactive") },
            ]}
          />
        }
        toolbar={
          canCreate ? (
            <Button type="button" variant="outline" onClick={state.seed} disabled={state.isSeeding}>
              <Sparkles />
              {t("seed")}
            </Button>
          ) : null
        }
        ordering={table.ordering}
        onOrderingChange={table.onOrderingChange}
        isLoading={query.isPending}
        isFetching={query.isFetching && !query.isPending}
        error={
          query.isError
            ? {
                /**
                 * Tải lại danh sách sau lỗi truy vấn, giữ bộ lọc hiện tại.
                 *
                 * @returns Promise kết quả refetch của React Query.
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
        bulkStatus={
          canUpdate
            ? createBooleanBulkStatus(
                { on: tStatus("active"), off: tStatus("inactive") },
                state.bulkSetActive,
              )
            : undefined
        }
        onBulkDelete={canDelete ? state.bulkDelete : undefined}
        aria-label={t("title")}
      />
    </>
  );
}
