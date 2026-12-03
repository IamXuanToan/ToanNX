"use client";

import { useCurrentUser } from "./use-current-user";

/**
 * Kiểm vai trò của người dùng hiện tại để điều khiển hiển thị.
 *
 * @param roleCode - Mã vai trò cần kiểm tra.
 * @returns True nếu dữ liệu người dùng đã tải có vai trò tương ứng.
 */
export function useHasRole(roleCode: string): boolean {
  const { data } = useCurrentUser();
  return Boolean(data?.roles.some((role) => role.code === roleCode));
}
