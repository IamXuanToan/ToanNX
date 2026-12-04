"use client";

import { useQuery } from "@tanstack/react-query";

import { iamKeys } from "../constants/query-keys";
import { IAM_PERMISSIONS } from "../permissions/iam-permission";
import { roleService } from "../services/role.service";
import { usePermission } from "./use-permission";

/**
 * Quản lý truy vấn vai trò, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @returns Vai trò dạng lựa chọn `{ value, label }` (chọn đối tượng nhận thông báo hệ thống).
 */
export function useRoleOptions() {
  const canReadRoles = usePermission(IAM_PERMISSIONS.roleRead);
  const query = useQuery({
    queryKey: [...iamKeys.all, "role-options"],
    /**
     * Thực hiện `roleService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `roleService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => roleService.listAll(signal),
    enabled: canReadRoles,
  });
  return (query.data ?? []).map((role) => ({
    value: role.id,
    label: role.name,
    description: role.code,
  }));
}
