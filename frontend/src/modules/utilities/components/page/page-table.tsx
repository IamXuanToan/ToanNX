"use client";

import type { ComponentProps } from "react";
import { Copy, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { DataTable } from "@/shares/components/common/data-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";
import { FilterSelect } from "@/shares/components/common/filter-select";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { toSafeHttpUrl } from "@/shares/lib/safe-url";
import { formatUserDisplayName, formatUserDisplayTooltip } from "@/shares/lib/user-display";

import { UTILITIES_ROUTES } from "../../constants/routes";
import { PAGE_STATUSES, PAGE_TYPES, type Page } from "../../types/page.types";
import { usePageTable } from "./hooks/use-page-table";

const STATUS_TONE = { DRAFT: "neutral", PUBLISHED: "success", UNPUBLISHED: "warning" } as const;

/**
 * Hợp đồng hàm dựng đường dẫn chi tiết từ định danh bản ghi.
 */
type DetailRouteFn = (id: string) => { pathname: string; params: Record<string, string> };

/**
 * Bảng trang: tiêu đề + URL công khai, loại trang (Affiliate, Bio, Donation, Legacy...),
 * đường dẫn giữa, trạng thái, chủ sở hữu, cập nhật; Sửa, Sao chép (nhân bản), Xóa, Xem.
 * Hỗ trợ truyền detailRoute và ownerId cho Client Portal.
 *
 * @param props - Quyền tạo/sửa/xóa, cờ hiện chủ sở hữu và các tùy biến điều hướng.
 * @param props.canCreate - Cờ quyền `canCreate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.showOwner - Cờ hiển thị thông tin chủ sở hữu trên bảng hoặc bộ lọc.
 * @param props.ownerOnly - Cờ yêu cầu giao diện hoặc truy vấn chỉ dùng dữ liệu của chủ sở hữu hiện tại.
 * @param props.ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
 * @param props.detailRoute - Hàm dựng đường dẫn xem chi tiết từ ID bản ghi.
 * @returns Bảng.
 */
export function PageTable({
  canCreate,
  canUpdate,
  canDelete,
  showOwner,
  ownerOnly,
  ownerId,
  detailRoute,
}: {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  showOwner: boolean;
  ownerOnly?: boolean;
  ownerId?: string;
  detailRoute?: DetailRouteFn;
}) {
  const t = useTranslations("utilities.customPages.pages");
  const state = usePageTable({ ownerOnly, ownerId, detailRoute });
  const { table, query } = state;

  /**
   * Dựng đường dẫn đích tương ứng bản ghi và ngữ cảnh điều hướng hiện tại.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Href chi tiết trang do detailRoute cung cấp hoặc route trang mặc định.
   */
  const getTargetHref = (id: string): ComponentProps<typeof Link>["href"] =>
    (detailRoute ? detailRoute(id) : UTILITIES_ROUTES.pageDetail(id)) as ComponentProps<
      typeof Link
    >["href"];

  const columns: DataTableColumn<Page>[] = [
    {
      id: "title",
      header: t("columns.title"),
      sortKey: "title",
      mobile: "title",
      className: "md:w-full",
      /**
       * Hiển thị ô `title` của bảng trang tùy chỉnh.
       *
       * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
       * @returns Nội dung ô bảng trang tùy chỉnh đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (page) => (
        <div className="min-w-0">
          <Link
            href={getTargetHref(page.id)}
            className="hover:text-primary block truncate font-medium underline-offset-4 hover:underline"
          >
            {page.title}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground inline-flex h-auto max-w-full items-center gap-1 truncate p-0 text-xs hover:bg-transparent"
            onClick={() => {
              void navigator.clipboard.writeText(page.publicUrl);
              toast.success(t("copied"));
            }}
            aria-label={t("copy", { url: page.publicUrl })}
          >
            <span className="truncate">{page.publicUrl.replace(/^https?:\/\//, "")}</span>
            <Copy aria-hidden className="size-3 shrink-0" />
          </Button>
        </div>
      ),
    },
    {
      id: "pageType",
      header: t("columns.pageType"),
      hideBelow: "lg",
      /**
       * Hiển thị ô `pageType` của bảng trang tùy chỉnh.
       *
       * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
       * @returns Nội dung ô bảng trang tùy chỉnh đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (page) => (
        <Badge variant="outline" className="text-xs font-normal">
          {t(`pageTypes.${page.pageType}`)}
        </Badge>
      ),
    },
    {
      id: "path",
      header: t("columns.path"),
      /**
       * Hiển thị ô `path` của bảng trang tùy chỉnh.
       *
       * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
       * @returns Nội dung ô bảng trang tùy chỉnh đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (page) => <span>/{page.path.segment}</span>,
    },
    {
      id: "status",
      header: t("columns.status"),
      sortKey: "status",
      /**
       * Hiển thị ô `status` của bảng trang tùy chỉnh.
       *
       * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
       * @returns Nội dung ô bảng trang tùy chỉnh đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (page) => (
        <StatusBadge tone={STATUS_TONE[page.status]}>{t(`statuses.${page.status}`)}</StatusBadge>
      ),
    },
    ...(showOwner
      ? [
          {
            id: "owner",
            header: t("columns.owner"),
            hideBelow: "xl" as const,
            /**
             * Hiển thị ô `owner` của bảng trang tùy chỉnh.
             *
             * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
             * @returns Nội dung ô bảng trang tùy chỉnh đã áp dụng định dạng và quyền thao tác khi có.
             */
            cell: (page: Page) => {
              const ownerLabel = formatUserDisplayName(page.owner);
              return (
                <AppTooltip content={formatUserDisplayTooltip(page.owner)}>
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
      hideBelow: "lg",
      /**
       * Hiển thị ô `updatedAt` của bảng trang tùy chỉnh.
       *
       * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
       * @returns Nội dung ô bảng trang tùy chỉnh đã áp dụng định dạng và quyền thao tác khi có.
       */
      cell: (page) => (
        <span className="text-muted-foreground">
          <TimestampText value={page.updatedAt} />
        </span>
      ),
    },
  ];

  return (
    <DataTable
      tableId="custom-pages"
      columns={columns}
      rows={query.data?.items}
      getRowId={(page) => page.id}
      getRowLabel={(page) => page.title}
      search={{ ...table.search, placeholder: t("searchPlaceholder") }}
      onClearFilters={table.hasFilters ? table.clearFilters : undefined}
      filters={
        <>
          <FilterSelect
            label={t("columns.pageType")}
            value={table.getFilterValues("pageType")}
            onValueChange={(values) => table.setFilterValues("pageType", values)}
            options={PAGE_TYPES.map((type) => ({
              value: type,
              label: t(`pageTypes.${type}`),
            }))}
          />
          <FilterSelect
            label={t("columns.path")}
            value={table.getFilterValues("path")}
            onValueChange={(values) => table.setFilterValues("path", values)}
            options={(state.paths.data ?? []).map((path) => ({
              value: path.id,
              label: `/${path.segment}`,
            }))}
          />
          <FilterSelect
            label={t("columns.status")}
            value={table.getFilterValues("status")}
            onValueChange={(values) => table.setFilterValues("status", values)}
            options={PAGE_STATUSES.map((status) => ({
              value: status,
              label: t(`statuses.${status}`),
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
      onView={state.view}
      onEdit={state.edit}
      onCopy={(page) => void state.duplicate(page)}
      onDelete={state.remove}
      can={{ update: canUpdate, create: canCreate, delete: canDelete }}
      rowActions={[
        {
          key: "openPublic",
          label: t("view"),
          icon: ExternalLink,
          /**
           * Xử lý thao tác bấm và chuyển tiếp các cập nhật cần thiết cho giao diện.
           *
           * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
           */
          onClick: (page) => {
            const safeUrl = toSafeHttpUrl(page.publicUrl);
            if (safeUrl) window.open(safeUrl, "_blank", "noopener,noreferrer");
          },
        },
      ]}
      bulkStatus={
        canUpdate
          ? {
              options: PAGE_STATUSES.map((status) => ({
                value: status,
                label: t(`statuses.${status}`),
              })),
              /**
               * Nhận giá trị thay đổi từ control và cập nhật trạng thái liên quan.
               *
               * @param pages - Các trang tùy chỉnh được chọn để xử lý hàng loạt.
               * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
               * @returns Kết quả callback cập nhật trạng thái; giá trị số được chuyển tiếp khi callback có
               * trả về.
               */
              onChange: (pages, value) => state.bulkSetStatus(pages, value as Page["status"]),
            }
          : undefined
      }
      onBulkDelete={canDelete ? state.bulkDelete : undefined}
      aria-label={t("title")}
    />
  );
}
