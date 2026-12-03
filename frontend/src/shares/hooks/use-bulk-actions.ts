"use client";

import type { QueryKey } from "@tanstack/react-query";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

/**
 * Phần service cần cho thao tác hàng loạt (có sẵn trong `createCrudService`). Tài nguyên chỉ xoá hàng loạt
 * (nhật ký) thì không có `bulkUpdate`.
 */
type BulkCapableService = {
  bulkDelete: (ids: string[]) => Promise<number>;
  bulkUpdate?: (ids: string[], patch: Record<string, unknown>) => Promise<number>;
};

/** Lỗi lập trình: gọi cập nhật hàng loạt trên tài nguyên không có `bulk-update`. */
const BULK_UPDATE_UNSUPPORTED = "Tài nguyên này không có bulk-update";

/**
 * Xoá / cập nhật hàng loạt chuẩn cho mọi bảng: gọi `POST …/bulk-delete` và `POST …/bulk-update` của tài nguyên
 * (BE bật bằng `bulk_delete_enabled` / `bulk_update_serializer_class`), toast theo số bản ghi, làm mới khóa đã
 * khai. Hook bảng chỉ cần gọi hook này thay vì viết `useBulkDeleteXxx` / `useBulkSetXxxActive` riêng.
 *
 * ```ts
 * const bulk = useBulkActions<Currency>({ service: currencyService, invalidate: [currencyKeys.all] });
 * <DataTable onBulkDelete={canDelete ? bulk.bulkDelete : undefined}
 * bulkStatus={canUpdate ? createBooleanBulkStatus(labels, (rows, on) => bulk.bulkUpdate(rows, { isActive: on })) : undefined} />
 * ```
 *
 * @param options - Service của tài nguyên và khóa cache cần làm mới.
 * @param options.service - Service có contract thao tác hàng loạt để hook gọi API.
 * @param options.invalidate - Các khóa React Query cần làm mới sau khi ghi dữ liệu thành công.
 * @returns `bulkDelete(rows)` và `bulkUpdate(rows, patch)` (patch camelCase, `apiClient` tự đổi snake_case).
 */
export function useBulkActions<T extends { id: string }>({
  service,
  invalidate,
}: {
  service: BulkCapableService;
  invalidate: QueryKey | readonly QueryKey[];
}) {
  const remove = useResourceMutation<string[], number>({
    /**
     * Thực hiện `service.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `service.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (ids) => service.bulkDelete(ids),
    invalidate,
    success: "bulkDeleted",
  });
  const update = useResourceMutation<{ ids: string[]; patch: Record<string, unknown> }, number>({
    /**
     * Thực hiện `service.bulkUpdate` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `patch`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.patch - Các trường cần cập nhật lên trạng thái hoặc bản ghi hiện tại.
     * @returns Dữ liệu phản hồi của `service.bulkUpdate`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: ({ ids, patch }) =>
      service.bulkUpdate
        ? service.bulkUpdate(ids, patch)
        : Promise.reject(new Error(BULK_UPDATE_UNSUPPORTED)),
    invalidate,
    success: "bulkUpdated",
  });
  return {
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (rows: T[]) => remove.mutateAsync(rows.map((row) => row.id)),
    /**
     * Cập nhật nhiều bản ghi trong một thao tác API.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param patch - Các trường cần cập nhật lên trạng thái hoặc bản ghi hiện tại.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkUpdate: (rows: T[], patch: Record<string, unknown>) =>
      update.mutateAsync({ ids: rows.map((row) => row.id), patch }),
  };
}
