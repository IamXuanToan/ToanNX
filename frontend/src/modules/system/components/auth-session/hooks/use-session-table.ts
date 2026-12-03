"use client";

import { useState } from "react";

import { pickAllowedValues, useTableState } from "@/shares/hooks/use-table-state";

import {
  useAdminSessions,
  useDeleteAdminSessions,
  useBulkRevokeAdminSessions,
  useRevokeAdminSession,
} from "../../../hooks/use-admin-sessions";
import { useCurrentUser } from "../../../hooks/use-current-user";
import { useAdminSessionUsers } from "../../../hooks/use-admin-session-users";
import { ADMIN_SESSION_STATUSES, type AdminSession } from "../../../types/admin-session.types";

/**
 * State bảng phiên: tìm/lọc người dùng và trạng thái (chọn nhiều)/sắp xếp/phân trang đồng bộ URL, thu hồi một phiên
 * (hỏi xác nhận) và thu hồi hàng loạt. Chỉ phiên đang hoạt động, không phải phiên hiện tại và
 * (với staff) không phải của superuser mới thu hồi/chọn được.
 *
 * @returns Truy vấn, state bảng và handler thu hồi.
 */
export function useSessionTable() {
  const table = useTableState({ ordering: "-created_at", filterKeys: ["status", "user"] });
  const users = useAdminSessionUsers();
  const query = useAdminSessions({
    ...table.filters,
    status: pickAllowedValues(table.getFilterValues("status"), ADMIN_SESSION_STATUSES),
    user: table.getFilterValues("user"),
  });
  const { data: current } = useCurrentUser();
  const remove = useDeleteAdminSessions();
  const mutation = useRevokeAdminSession();
  const bulkMutation = useBulkRevokeAdminSessions();
  const [pendingSession, setPendingSession] = useState<AdminSession | null>(null);

  /**
   * Thu hồi phiên được chọn sau khi người dùng xác nhận.
   */
  const confirmRevoke = () => {
    if (!pendingSession) return;
    mutation.mutate(pendingSession.id, {
      /**
       * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
       */
      onSuccess: () => setPendingSession(null),
    });
  };

  return {
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param session - Phiên đăng nhập đang được hiển thị hoặc thao tác.
     * @returns Số bản ghi được thao tác xóa xử lý thành công.
     */
    remove: (session: AdminSession) => remove.mutateAsync([session.id]),
    /**
     * Yêu cầu xóa các bản ghi được chọn qua thao tác hàng loạt.
     *
     * @param sessions - Các phiên đăng nhập được chọn để xử lý hàng loạt.
     * @returns Số bản ghi đã được xóa thành công.
     */
    bulkDelete: (sessions: AdminSession[]) =>
      remove.mutateAsync(sessions.map((session) => session.id)),
    /**
     * Kiểm điều kiện `canDeleteSession` trước khi dùng giá trị hoặc cho phép thao tác phiên đăng nhập.
     *
     * @param session - Phiên đăng nhập đang được hiển thị hoặc thao tác.
     * @returns `true` nếu phiên không phải phiên hiện tại và tài khoản đủ điều kiện thao tác phiên của superuser.
     */
    canDeleteSession: (session: AdminSession) =>
      !session.isCurrent && (!session.userIsSuperuser || Boolean(current?.user.isSuperuser)),
    query,
    users,
    /**
     * Tải lại dữ liệu hiện tại sau thao tác hoặc yêu cầu của người dùng.
     *
     * @returns Tuple kết quả các truy vấn được tải lại để đồng bộ danh sách hiện tại.
     */
    reload: () => Promise.all([query.refetch(), users.refetch()]),
    table,
    pendingSession,
    isRevoking: mutation.isPending,
    requestRevoke: setPendingSession,
    /**
     * Đóng hộp thoại thu hồi phiên và dọn bản ghi đang chọn.
     */
    closeRevoke: () => setPendingSession(null),
    confirmRevoke,
    /**
     * Thu hồi các phiên đăng nhập được chọn qua thao tác hàng loạt.
     *
     * @param sessions - Các phiên đăng nhập được chọn để xử lý hàng loạt.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkRevoke: (sessions: AdminSession[]) =>
      bulkMutation.mutateAsync(sessions.map((session) => session.id)),
    /**
     * Kiểm điều kiện `canRevokeSession` trước khi dùng giá trị hoặc cho phép thao tác phiên đăng nhập.
     *
     * @param session - Phiên đăng nhập đang được hiển thị hoặc thao tác.
     * @returns `true` nếu phiên đang ACTIVE, không phải phiên hiện tại và tài khoản đủ điều kiện thao tác phiên của superuser.
     */
    canRevokeSession: (session: AdminSession) =>
      session.status === "ACTIVE" &&
      !session.isCurrent &&
      (!session.userIsSuperuser || Boolean(current?.user.isSuperuser)),
  };
}
