"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { authKeys } from "@/modules/system/constants/query-keys";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { iamKeys } from "../constants/query-keys";
import { rolePermissionService } from "../services/role-permission.service";
import { roleService } from "../services/role.service";
import { userRoleService } from "../services/user-role.service";
import type { RoleInput } from "../types/iam.types";

/** Đổi vai trò/quyền có thể ảnh hưởng chính người đang đăng nhập nên luôn làm mới `authKeys.me()`. */
const INVALIDATE = [iamKeys.all, authKeys.me()];

/**
 * Quản lý thao tác ghi `iam-mutations`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation tạo vai trò (lỗi do form tự hiển thị).
 */
export function useCreateRole() {
  return useResourceMutation({
    /**
     * Thực hiện `roleService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `roleService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: RoleInput) => roleService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}

/**
 * Quản lý thao tác ghi `iam-mutations`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Id vai trò.
 * @returns Mutation cập nhật vai trò (lỗi do form tự hiển thị).
 */
export function useUpdateRole(id: string) {
  return useResourceMutation({
    /**
     * Thực hiện `roleService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `roleService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: Omit<RoleInput, "code">) => roleService.update(id, input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}

/**
 * Quản lý thao tác ghi `iam-mutations`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xoá mềm một vai trò.
 */
export function useDeleteRole() {
  return useResourceMutation({
    /**
     * Thực hiện `roleService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => roleService.delete(id),
    invalidate: INVALIDATE,
    success: "deleted",
  });
}

/**
 * Quản lý thao tác ghi `iam-mutations`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation bật/tắt nhiều vai trò.
 */
export function useBulkSetRolesActive() {
  return useResourceMutation({
    /**
     * Thực hiện `roleService.bulkSetActive` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `isActive`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.isActive - Trạng thái kích hoạt mới cần áp dụng.
     * @returns Dữ liệu phản hồi của `roleService.bulkSetActive`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ ids, isActive }: { ids: string[]; isActive: boolean }) =>
      roleService.bulkSetActive(ids, isActive),
    invalidate: INVALIDATE,
    success: "bulkUpdated",
  });
}

/**
 * Quản lý thao tác ghi `iam-mutations`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xoá mềm nhiều vai trò.
 */
export function useBulkDeleteRoles() {
  return useResourceMutation({
    /**
     * Thực hiện `roleService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `roleService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (ids: string[]) => roleService.bulkDelete(ids),
    invalidate: INVALIDATE,
    success: "bulkDeleted",
  });
}

/**
 * Phần chênh giữa hai danh sách id: cần thêm và cần gỡ.
 *
 * @param from - Đang có.
 * @param to - Muốn có.
 * @returns Id cần thêm và cần gỡ.
 */
export function diffIds(from: readonly string[], to: readonly string[]) {
  return {
    added: to.filter((id) => !from.includes(id)),
    removed: from.filter((id) => !to.includes(id)),
  };
}

/**
 * Đồng bộ một tập id về đúng danh sách mong muốn (dùng chung cho tạo và sửa) bằng **một request**:
 * BE gán phần mới, gỡ phần bị bỏ trong một transaction, lỗi một mục thì không đổi gì. Không có chênh lệch
 * thì không gọi API. Lỗi thì toast và ném tiếp để form xử lý (bản ghi chính đã lưu).
 *
 * @param sync - Gửi toàn bộ id mong muốn của một bản ghi.
 * @returns Mutation `{ id, from, to }`.
 */
function useSyncMutation(sync: (ownerId: string, ids: readonly string[]) => Promise<unknown>) {
  const queryClient = useQueryClient();
  const errorMessage = useApiErrorMessage();
  return useMutation({
    /**
     * Gửi yêu cầu ghi dữ liệu bằng tham số của mutation.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `from`, `to`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.from - Vị trí hoặc mốc bắt đầu của khoảng cần xét.
     * @param options.to - Vị trí hoặc mốc kết thúc của khoảng cần xét.
     */
    mutationFn: async ({
      id,
      from,
      to,
    }: {
      id: string;
      from: readonly string[];
      to: readonly string[];
    }) => {
      const { added, removed } = diffIds(from, to);
      if (added.length || removed.length) await sync(id, to);
    },
    /**
     * Chuyển lỗi thao tác thành trạng thái hoặc thông báo giao diện.
     *
     * @param error - Lỗi nhận được từ request hoặc bước xử lý trước.
     * @returns ID thông báo lỗi do toast.error tạo để caller có thể tham chiếu thông báo.
     */
    onError: (error: unknown) => toast.error(errorMessage(error)),
    /**
     * Dọn hoặc đồng bộ trạng thái sau khi thao tác kết thúc, kể cả thành công hay lỗi.
     *
     * @returns Tuple kết quả các bước đồng bộ cache đã thực hiện sau mutation.
     */
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: iamKeys.all }),
        queryClient.invalidateQueries({ queryKey: authKeys.me() }),
      ]),
  });
}

/**
 * Điều phối dữ liệu và các tương tác của giao diện `iam-mutations`.
 *
 * @returns Mutation đồng bộ vai trò của một người dùng (`id` = id người dùng).
 */
export function useSyncUserRoles() {
  return useSyncMutation((userId, roleIds) => userRoleService.sync(userId, roleIds));
}

/**
 * Điều phối dữ liệu và các tương tác của giao diện `iam-mutations`.
 *
 * @returns Mutation đồng bộ quyền của một vai trò (`id` = id vai trò).
 */
export function useSyncRolePermissions() {
  return useSyncMutation((roleId, permissionIds) =>
    rolePermissionService.sync(roleId, permissionIds),
  );
}
