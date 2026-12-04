"use client";

import { useQuery } from "@tanstack/react-query";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";

/**
 * Lấy chi tiết một liên kết rút gọn.
 *
 * @param id - Id link.
 * @param enabled - Tải khi cần.
 * @returns Truy vấn React Query chi tiết link rút gọn.
 */
export function useShortLink(id: string, enabled = true) {
  return useQuery({
    queryKey: shortLinkKeys.detail(id),
    /**
     * Thực hiện `shortLinkService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `shortLinkService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => shortLinkService.get(id, signal),
    enabled,
  });
}
