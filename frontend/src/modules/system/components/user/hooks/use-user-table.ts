"use client";

import { useRouter } from "@/i18n/navigation";
import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { pickAllowedValues, useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { SYSTEM_ROUTES } from "../../../constants/routes";
import { useBulkDeleteUsers } from "../../../hooks/use-bulk-delete-users";
import { useBulkSetUsersActive } from "../../../hooks/use-bulk-set-users-active";
import { useDeleteUser } from "../../../hooks/use-delete-user";
import { useUsers } from "../../../hooks/use-users";
import { USER_ACCESS_VALUES, type User } from "../../../types/user.types";

/**
 * Dữ liệu và hành động của bảng người dùng: state chuẩn của bảng (tìm, sắp xếp, phân trang đồng bộ URL),
 * truy vấn, sửa, sao chép, khoá/mở (cột Trạng thái), xoá, thao tác hàng loạt. Không cho chọn/xoá/khoá chính mình.
 *
 * @returns Truy vấn, state bảng và handler.
 */
export function useUserTable() {
  const router = useRouter();
  const table = useTableState({
    ordering: "-created_at",
    filterKeys: ["role", "isActive", "access"],
  });
  const role = table.getFilterValues("role");
  const query = useUsers({
    ...table.filters,
    role: role.length ? role : undefined,
    isActive: pickAllowedValues(table.getFilterValues("isActive"), ["true", "false"] as const),
    access: pickAllowedValues(table.getFilterValues("access"), USER_ACCESS_VALUES),
  });
  const { data: current } = useCurrentUser();
  const remove = useDeleteUser();
  const bulkSetActive = useBulkSetUsersActive();
  const bulkDelete = useBulkDeleteUsers();
  /**
   * Kiểm điều kiện `isSelf` trước khi dùng giá trị hoặc cho phép thao tác người dùng.
   *
   * @param user - Thông tin người dùng cần hiển thị hoặc thao tác.
   * @returns `true` khi ID bản ghi trùng ID người dùng đang đăng nhập; ngược lại `false`.
   */
  const isSelf = (user: User) => user.id === current?.user.id;

  return {
    query,
    table,
    isSelf,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param user - Thông tin người dùng cần hiển thị hoặc thao tác.
     */
    view: (user: User) => router.push(SYSTEM_ROUTES.userDetail(user.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param user - Thông tin người dùng cần hiển thị hoặc thao tác.
     */
    edit: (user: User) => router.push(withEditMode(SYSTEM_ROUTES.userDetail(user.id))),
    /**
     * Sao chép nội dung đã chọn vào clipboard.
     *
     * @param user - Thông tin người dùng cần hiển thị hoặc thao tác.
     */
    copy: (user: User) =>
      router.push({ pathname: SYSTEM_ROUTES.userCreate, query: { copyFrom: user.id } }),
    /**
     * Cập nhật trạng thái kích hoạt của bản ghi.
     *
     * @param user - Thông tin người dùng cần hiển thị hoặc thao tác.
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     */
    setActive: (user: User, isActive: boolean) =>
      bulkSetActive.mutate({ ids: [user.id], isActive }),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param user - Thông tin người dùng cần hiển thị hoặc thao tác.
     */
    remove: (user: User) => remove.mutateAsync(user.id),
    /**
     * Cập nhật trạng thái kích hoạt của các bản ghi được chọn.
     *
     * @param users - Các người dùng được chọn để xử lý hàng loạt.
     * @param isActive - Trạng thái kích hoạt mới cần áp dụng.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetActive: (users: User[], isActive: boolean) =>
      bulkSetActive.mutateAsync({ ids: users.map((user) => user.id), isActive }),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param users - Các người dùng được chọn để xử lý hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (users: User[]) => bulkDelete.mutateAsync(users.map((user) => user.id)),
  };
}
