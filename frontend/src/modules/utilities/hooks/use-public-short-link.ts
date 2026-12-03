"use client";

import { useQuery } from "@tanstack/react-query";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";

/**
 * Lấy thông tin công khai của một liên kết rút gọn qua slug (gọi API phía client).
 *
 * @param slug - Slug của short link.
 * @param enabled - Tải khi cần.
 * @returns Truy vấn React Query thông tin link rút gọn công khai.
 */
export function usePublicShortLink(slug: string, enabled = true) {
  return useQuery({
    queryKey: shortLinkKeys.resolve(slug),
    /**
     * Thực hiện `shortLinkService.resolve` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `shortLinkService.resolve`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => shortLinkService.resolve(slug, signal),
    enabled: Boolean(slug) && enabled,
    retry: false,
  });
}
