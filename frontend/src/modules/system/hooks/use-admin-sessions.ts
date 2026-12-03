"use client";

import { useTranslations } from "next-intl";

import { useListQuery } from "@/shares/hooks/use-list-query";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { authKeys } from "../constants/query-keys";
import { adminAuthSessionService } from "../services/admin-auth-session.service";
import type { AdminSessionFilters } from "../types/admin-session.types";

const INVALIDATE = [authKeys.adminSessions(), authKeys.adminSessionUsers()];

/**
 * Quản lý truy vấn phiên đăng nhập, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Bộ lọc đã áp dụng.
 * @returns Truy vấn phiên của mọi người dùng.
 */
export function useAdminSessions(filters: AdminSessionFilters) {
  return useListQuery(authKeys.adminSessions(filters), (signal) =>
    adminAuthSessionService.list(filters, signal),
  );
}

/**
 * Quản lý thao tác ghi phiên đăng nhập, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation thu hồi phiên, thông báo kết quả và làm mới danh sách.
 */
export function useRevokeAdminSession() {
  const t = useTranslations("system.auth.sessions");
  return useResourceMutation({
    /**
     * Thực hiện `adminAuthSessionService.revoke` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => adminAuthSessionService.revoke(id),
    invalidate: INVALIDATE,
    /**
     * Thực hiện các cập nhật cache hoặc giao diện khi thao tác thành công.
     *
     * @returns Nội dung thông báo thành công tương ứng kết quả thao tác.
     */
    success: () => t("revoked"),
  });
}

/**
 * Quản lý thao tác ghi phiên đăng nhập, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation thu hồi nhiều phiên, thông báo số phiên đã thu hồi và làm mới danh sách.
 */
export function useBulkRevokeAdminSessions() {
  const t = useTranslations("system.auth.sessions");
  return useResourceMutation({
    /**
     * Thực hiện `adminAuthSessionService.bulkRevoke` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `adminAuthSessionService.bulkRevoke`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    mutationFn: (ids: string[]) => adminAuthSessionService.bulkRevoke(ids),
    invalidate: INVALIDATE,
    /**
     * Thực hiện các cập nhật cache hoặc giao diện khi thao tác thành công.
     *
     * @param count - Số phần tử cần hiển thị hoặc giới hạn.
     * @returns Nội dung thông báo thành công tương ứng kết quả thao tác.
     */
    success: (count) => t("bulkRevoked", { count }),
  });
}

/**
 * Quản lý thao tác ghi phiên đăng nhập, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mềm phiên và làm mới danh sách.
 */
export function useDeleteAdminSessions() {
  return useResourceMutation({
    /**
     * Thực hiện `adminAuthSessionService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `adminAuthSessionService.bulkDelete`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    mutationFn: (ids: string[]) => adminAuthSessionService.bulkDelete(ids),
    invalidate: INVALIDATE,
    success: "bulkDeleted",
  });
}
