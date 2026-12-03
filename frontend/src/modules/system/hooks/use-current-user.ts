"use client";

import { useQuery } from "@tanstack/react-query";

import { authKeys } from "../constants/query-keys";
import { currentUserService } from "../services/current-user.service";

const CURRENT_USER_STALE_MS = 60_000;

/**
 * Lấy người dùng đang đăng nhập kèm vai trò và quyền hiệu lực.
 *
 * @param options - `enabled` để tắt truy vấn khi chưa cần.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Trạng thái truy vấn React Query.
 */
export function useCurrentUser(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: authKeys.me(),
    /**
     * Đọc danh tính và quyền hiện tại với tín hiệu của React Query.
     *
     * @param context - Ngữ cảnh query chứa signal hủy chờ kết quả.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Hồ sơ người dùng kèm quyền do service trả về.
     */
    queryFn: ({ signal }) => currentUserService.get(signal),
    staleTime: CURRENT_USER_STALE_MS,
    retry: false,
    enabled: options.enabled ?? true,
  });
}
