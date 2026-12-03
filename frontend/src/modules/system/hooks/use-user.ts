"use client";

import { useQuery } from "@tanstack/react-query";

import { accountKeys } from "../constants/query-keys";
import { userService } from "../services/user.service";

/**
 * Chi tiết người dùng.
 *
 * @param id - Id người dùng.
 * @param options - `enabled` để chỉ tải khi cần (ví dụ sao chép).
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Truy vấn React Query chi tiết người dùng.
 */
export function useUser(id: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: accountKeys.user(id),
    /**
     * Thực hiện `userService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `userService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của React
     * Query.
     */
    queryFn: ({ signal }) => userService.get(id, signal),
    enabled: options.enabled ?? true,
  });
}
