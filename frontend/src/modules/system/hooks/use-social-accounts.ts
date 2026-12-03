"use client";

import { useQuery } from "@tanstack/react-query";

import { authKeys } from "../constants/query-keys";
import { authService } from "../services/auth.service";

/**
 * Đọc liên kết xã hội của phiên hiện tại khi màn hồ sơ đang mở.
 *
 * @param enabled - Có tải danh sách hay không; dialog đóng thì không phát request mới.
 * @returns Query chứa danh sách liên kết và trạng thái tải/lỗi.
 */
export function useSocialAccounts(enabled: boolean) {
  return useQuery({
    queryKey: authKeys.socialAccounts(),
    /**
     * Tải danh sách qua service và giữ tín hiệu hủy của React Query.
     *
     * @param context - Ngữ cảnh query có signal riêng của lượt tải.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Các tài khoản xã hội được liên kết với người dùng hiện tại.
     */
    queryFn: ({ signal }) => authService.listSocialAccounts(signal),
    enabled,
  });
}
