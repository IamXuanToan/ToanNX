"use client";

import { useRouter } from "@/i18n/navigation";
import { pickAllowedValues, useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { SYSTEM_ROUTES } from "../../../constants/routes";
import {
  useBulkDeleteRoles,
  useBulkSetRolesActive,
  useDeleteRole,
} from "../../../hooks/use-iam-mutations";
import { useRoles } from "../../../hooks/use-iam-queries";
import { ROLE_AUTO_GRANT_VALUES, type Role } from "../../../types/iam.types";

const BOOLEAN_VALUES = ["true", "false"] as const;

/**
 * Dữ liệu và hành động của bảng vai trò: state chuẩn của bảng (tìm, sắp xếp, phân trang đồng bộ URL),
 * truy vấn, sửa, sao chép, bật/tắt (cột Trạng thái), xoá, thao tác hàng loạt. Vai trò hệ thống không chọn, không xoá được.
 *
 * @returns Truy vấn, state bảng và handler.
 */
export function useRoleTable() {
  const router = useRouter();
  const table = useTableState({
    ordering: "-created_at",
    filterKeys: ["isActive", "isSystem", "autoGrant"],
  });
  const query = useRoles({
    ...table.filters,
    isActive: pickAllowedValues(table.getFilterValues("isActive"), BOOLEAN_VALUES),
    isSystem: pickAllowedValues(table.getFilterValues("isSystem"), BOOLEAN_VALUES),
    autoGrant: pickAllowedValues(table.getFilterValues("autoGrant"), ROLE_AUTO_GRANT_VALUES),
  });
  const remove = useDeleteRole();
  const bulkSetActive = useBulkSetRolesActive();
  const bulkDelete = useBulkDeleteRoles();

  return {
    query,
    table,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param role - Vai trò được chọn để hiển thị hoặc thao tác.
     */
    view: (role: Role) => router.push(SYSTEM_ROUTES.roleDetail(role.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param role - Vai trò được chọn để hiển thị hoặc thao tác.
     */
    edit: (role: Role) => router.push(withEditMode(SYSTEM_ROUTES.roleDetail(role.id))),
    /**
     * Sao chép nội dung đã chọn vào clipboard.
     *
     * @param role - Vai trò được chọn để hiển thị hoặc thao tác.
     */
    copy: (role: Role) =>
      router.push({ pathname: SYSTEM_ROUTES.roleCreate, query: { copyFrom: role.id } }),
    /**
     * Cập nhật trạng thái kích hoạt của bản ghi.
     *
     * @param role - Vai trò được chọn để hiển thị hoặc thao tác.
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     */
    setActive: (role: Role, isActive: boolean) =>
      bulkSetActive.mutate({ ids: [role.id], isActive }),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param role - Vai trò được chọn để hiển thị hoặc thao tác.
     */
    remove: (role: Role) => remove.mutateAsync(role.id),
    /**
     * Cập nhật trạng thái kích hoạt của các bản ghi được chọn.
     *
     * @param roles - Các vai trò được chọn để xử lý hàng loạt.
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetActive: (roles: Role[], isActive: boolean) =>
      bulkSetActive.mutateAsync({ ids: roles.map((role) => role.id), isActive }),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param roles - Các vai trò được chọn để xử lý hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (roles: Role[]) => bulkDelete.mutateAsync(roles.map((role) => role.id)),
  };
}
