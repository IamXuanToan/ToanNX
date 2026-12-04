"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "./use-permission";
import { SESSION_PERMISSIONS } from "../permissions/session-permission";
import { authKeys } from "../constants/query-keys";
import { adminAuthSessionService } from "../services/admin-auth-session.service";

/**
 * Quản lý truy vấn phiên đăng nhập, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác. Mặc định `true`.
 * @returns Danh mục chủ phiên dùng cùng quyền đọc phiên, gồm trạng thái tải và thử lại.
 */
export function useAdminSessionUsers(enabled = true) {
  const canReadSessions = usePermission(SESSION_PERMISSIONS.sessionRead);
  return useQuery({
    queryKey: authKeys.adminSessionUsers(),
    /**
     * Thực hiện `adminAuthSessionService.listUsers` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `adminAuthSessionService.listUsers`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    queryFn: ({ signal }) => adminAuthSessionService.listUsers(signal),
    enabled: enabled && canReadSessions,
  });
}
