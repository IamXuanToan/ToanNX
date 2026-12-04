"use client";

import { useQuery } from "@tanstack/react-query";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";

/**
 * Đọc thống kê cá nhân sau khi biết tài khoản và có quyền đọc link.
 *
 * @param ownerId - Tài khoản hiện tại, dùng tách cache; không gửi owner tùy ý lên server.
 * @param enabled - Quyền đọc thống kê; mặc định true.
 * @returns Truy vấn tổng link/click và nhóm top link của tài khoản.
 */
export function useShortLinkStats(ownerId?: string, enabled = true) {
  return useQuery({
    queryKey: shortLinkKeys.stats(ownerId),
    /**
     * Tải thống kê, chuyển tín hiệu hủy của query.
     *
     * @param context - Ngữ cảnh query.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Thống kê cá nhân.
     */
    queryFn: ({ signal }) => shortLinkService.stats(signal),
    enabled: Boolean(ownerId) && enabled,
  });
}
