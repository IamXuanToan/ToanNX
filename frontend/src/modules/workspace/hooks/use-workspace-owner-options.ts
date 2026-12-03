"use client";

import { useQuery } from "@tanstack/react-query";

import { accountKeys } from "@/modules/system/constants/query-keys";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { USER_PERMISSIONS } from "@/modules/system/permissions/user-permission";
import { userService } from "@/modules/system/services/user.service";
import { formatUserDisplayName } from "@/shares/lib/user-display";

/**
 * Tải danh sách người dùng để lọc/hiển thị cột Chủ sở hữu khi người dùng hiện tại có
 * đồng thời `<resource>.manage_all` và `system.user.read`.
 *
 * @param manageAllPermission - Mã quyền `manage_all` của tài nguyên Workspace.
 * @returns Cờ `canManageAll`, `canFilterOwner` và danh sách option `{ value, label }`.
 */
export function useWorkspaceOwnerOptions(manageAllPermission: string) {
  const canManageAll = usePermission(manageAllPermission);
  const canReadUsers = usePermission(USER_PERMISSIONS.userRead);
  const canFilterOwner = canManageAll && canReadUsers;

  const query = useQuery({
    queryKey: accountKeys.users({ scope: "workspace-owner-options", ordering: "email" }),
    /**
     * Thực hiện `userService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `userService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => userService.listAll({ ordering: "email" }, signal),
    enabled: canFilterOwner,
  });

  return {
    canManageAll,
    canFilterOwner,
    ownerOptions: (query.data ?? []).map((user) => ({
      value: user.id,
      label: formatUserDisplayName(user),
    })),
  };
}
