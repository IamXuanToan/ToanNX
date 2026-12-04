"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { usePermission } from "./use-permission";
import { IAM_PERMISSIONS } from "../permissions/iam-permission";
import { iamKeys } from "../constants/query-keys";
import { permissionService } from "../services/permission.service";
import { roleService } from "../services/role.service";
import { userRoleService } from "../services/user-role.service";
import type { RoleFilters } from "../types/iam.types";

/**
 * Quản lý truy vấn `iam-queries`, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Đủ vai trò cho bộ lọc và ô chọn, không cắt ở trang đầu.
 */
export function useRoleOptions(options: { enabled?: boolean } = {}) {
  const canReadRoles = usePermission(IAM_PERMISSIONS.roleRead);
  return useQuery({
    queryKey: iamKeys.roleOptions(),
    /**
     * Thực hiện `roleService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `roleService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => roleService.listAll(signal),
    enabled: (options.enabled ?? true) && canReadRoles,
  });
}

/**
 * Vai trò đang gán cho người dùng.
 *
 * @param userId - Id người dùng.
 * @param options - `enabled` để chỉ tải khi có quyền.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Truy vấn React Query.
 */
export function useUserRoles(userId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: iamKeys.userRoles(userId),
    /**
     * Thực hiện `userRoleService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `userRoleService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => userRoleService.list(userId, signal),
    enabled: options.enabled ?? true,
  });
}

/**
 * Danh sách vai trò (giữ dữ liệu trang trước khi chuyển trang).
 *
 * @param filters - Từ khóa và phân trang.
 * @param options - `enabled` để chỉ tải khi cần.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Truy vấn React Query.
 */
export function useRoles(filters: RoleFilters, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: iamKeys.roles(filters),
    /**
     * Thực hiện `roleService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `roleService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi của React
     * Query.
     */
    queryFn: ({ signal }) => roleService.list(filters, signal),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

/**
 * Chi tiết vai trò kèm quyền.
 *
 * @param id - Id vai trò.
 * @param options - `enabled` để chỉ tải khi cần (ví dụ sao chép).
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Truy vấn React Query.
 */
export function useRole(id: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: iamKeys.role(id),
    /**
     * Thực hiện `roleService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `roleService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của React
     * Query.
     */
    queryFn: ({ signal }) => roleService.get(id, signal),
    enabled: options.enabled ?? true,
  });
}

/**
 * Danh sách quyền.
 *
 * @param options - `enabled` để chỉ tải khi có quyền xem.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Truy vấn React Query.
 */
export function usePermissions(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: iamKeys.permissions(),
    /**
     * Thực hiện `permissionService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `permissionService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => permissionService.list(signal),
    staleTime: Infinity,
    enabled: options.enabled ?? true,
  });
}
