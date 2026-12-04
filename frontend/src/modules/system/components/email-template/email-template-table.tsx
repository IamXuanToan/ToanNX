"use client";

import type { ComponentProps } from "react";
import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Badge } from "@/shares/components/ui/badge";
import { formatUserDisplayName } from "@/shares/lib/user-display";

import { SYSTEM_ROUTES } from "../../constants/routes";
import type { EmailTemplate } from "../../types/email-template.types";
import { useEmailTemplateTable } from "./hooks/use-email-template-table";

/**
 * Giá trị context chia sẻ dữ liệu và thao tác mẫu email trong cây component.
 */
type RouteContext = "admin" | "portal";

/**
 * Bảng danh sách mẫu email: hỗ trợ lọc theo phạm vi (`SYSTEM`/`PERSONAL`), nhóm nghiệp vụ,
 * trạng thái; xem/sửa/xóa theo quyền và nhân bản mẫu hệ thống thành mẫu cá nhân.
 *
 * @param props - Quyền thao tác, cờ hiện chủ sở hữu và ngữ cảnh điều hướng.
 * @param props.canCreate - Cờ quyền `canCreate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.showOwner - Cờ hiển thị thông tin chủ sở hữu trên bảng hoặc bộ lọc.
 * @param props.routeContext - Ngữ cảnh Admin hoặc Client Portal để chọn đường dẫn và cách hiển thị. Mặc định `"admin"`.
 * @returns Bảng dữ liệu mẫu email.
 */
export function EmailTemplateTable({
  canCreate,
  canUpdate,
  canDelete,
  showOwner,
  routeContext = "admin",
}: {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canManageAll: boolean;
  showOwner: boolean;
  routeContext?: RouteContext;
}) {
  const t = useTranslations("system.emailTemplates");
  const state = useEmailTemplateTable({ routeContext });
  const { table, query } = state;

  /**
   * Dựng đường dẫn đích tương ứng bản ghi và ngữ cảnh điều hướng hiện tại.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Href chi tiết mẫu email trong Portal hoặc Admin theo routeContext.
   */
  const getTargetHref = (id: string): ComponentProps<typeof Link>["href"] =>
    (routeContext === "portal"
      ? { pathname: "/portal/email-templates/[id]" as const, params: { id } }
      : SYSTEM_ROUTES.emailTemplateDetail(id)) as ComponentProps<typeof Link>["href"];

  /**
   * Chọn biến thể màu hiển thị theo trạng thái bản ghi.
   *
   * @param status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
   * @returns Biến thể Badge phù hợp trạng thái hiện tại của bản ghi.
   */
  const statusVariant = (status: EmailTemplate["status"]) => {
    if (status === "ACTIVE") return "default" as const;
    if (status === "DRAFT") return "secondary" as const;
    return "outline" as const;
  };

  const columns: DataTableColumn<EmailTemplate>[] = [
    {
      id: "name",
      header: t("fields.name"),
      sortKey: "name",
      mobile: "title",
      /**
       * Hiển thị ô `name` của bảng mẫu email.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng mẫu email đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => (
        <div className="min-w-0">
          <Link href={getTargetHref(row.id)} className="font-medium hover:underline">
            {row.name}
          </Link>
          <p className="text-muted-foreground font-mono text-xs">{row.code}</p>
        </div>
      ),
    },
    {
      id: "scope",
      header: t("fields.scope"),
      /**
       * Hiển thị ô `scope` của bảng mẫu email.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng mẫu email đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => (
        <Badge variant={row.scope === "SYSTEM" ? "secondary" : "outline"}>
          {t(`scopes.${row.scope}`)}
        </Badge>
      ),
    },
    {
      id: "category",
      header: t("fields.category"),
      /**
       * Hiển thị ô `category` của bảng mẫu email.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng mẫu email đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => <span className="text-sm">{t(`categories.${row.category}`)}</span>,
    },
    {
      id: "status",
      header: t("fields.status"),
      /**
       * Hiển thị ô `status` của bảng mẫu email.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng mẫu email đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => (
        <Badge variant={statusVariant(row.status)}>{t(`statuses.${row.status}`)}</Badge>
      ),
    },
    ...(showOwner
      ? [
          {
            id: "owner",
            header: t("fields.owner"),
            /**
             * Hiển thị ô `owner` của bảng mẫu email.
             *
             * @param row - Dòng dữ liệu hiện tại của bảng.
             * @returns Nội dung ô bảng mẫu email đã áp dụng định dạng và quyền thao tác khi có.
             */
            cell: (row: EmailTemplate) =>
              row.owner ? (
                <span className="text-sm">{formatUserDisplayName(row.owner)}</span>
              ) : (
                <span className="text-muted-foreground text-xs">{t("scopes.SYSTEM")}</span>
              ),
          } satisfies DataTableColumn<EmailTemplate>,
        ]
      : []),
    {
      id: "updatedAt",
      header: t("fields.updatedAt"),
      sortKey: "updated_at",
      /**
       * Hiển thị phần giao diện mẫu email và kết nối các tương tác của component.
       *
       * @param row - Dòng dữ liệu hiện tại của bảng.
       * @returns Nội dung ô bảng mẫu email đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (row) => <TimestampText value={row.updatedAt} />,
    },
  ];

  return (
    <DataTable
      tableId="email-templates"
      columns={columns}
      rows={query.data?.items}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.name}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label={t("fields.scope")}
            value={table.getFilterValues("scope")}
            onValueChange={(values) => table.setFilterValues("scope", values)}
            options={[
              { value: "SYSTEM", label: t("scopes.SYSTEM") },
              { value: "PERSONAL", label: t("scopes.PERSONAL") },
            ]}
          />
          <FilterSelect
            label={t("fields.category")}
            value={table.getFilterValues("category")}
            onValueChange={(values) => table.setFilterValues("category", values)}
            options={[
              { value: "FEEDBACK_THANKS", label: t("categories.FEEDBACK_THANKS") },
              ...(routeContext === "admin"
                ? [
                    { value: "AUTH", label: t("categories.AUTH") },
                    { value: "NOTIFICATION", label: t("categories.NOTIFICATION") },
                  ]
                : []),
              { value: "CUSTOM", label: t("categories.CUSTOM") },
            ]}
          />
          <FilterSelect
            label={t("fields.status")}
            value={table.getFilterValues("status")}
            onValueChange={(values) => table.setFilterValues("status", values)}
            options={[
              { value: "ACTIVE", label: t("statuses.ACTIVE") },
              { value: "DRAFT", label: t("statuses.DRAFT") },
              { value: "ARCHIVED", label: t("statuses.ARCHIVED") },
            ]}
          />
        </div>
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
      can={{
        update: canUpdate,
        delete: canDelete,
      }}
      rowActions={
        canCreate
          ? [
              {
                key: "duplicate",
                label: t("actions.duplicate"),
                icon: Copy,
                onClick: state.duplicateRow,
              },
            ]
          : undefined
      }
      onBulkDelete={canDelete ? state.bulkRemove : undefined}
    />
  );
}
